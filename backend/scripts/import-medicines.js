/**
 * Import anti-diabetic, insulin and anti-hypertensive medicines into the `medicines` table
 * from the public NIH RxNorm / RxClass web service (no API key needed).
 *
 *   npm run import-medicines              -> import
 *   npm run import-medicines -- --dry-run -> only show what would be added
 *
 * Why import into the database instead of calling the API from the website?
 *   - the medicine list keeps working without internet (e.g. during a demo / viva)
 *   - the list loads instantly
 *   - drug-interaction rows need real medicine_id values to point to
 *
 * Source: https://lhncbc.nlm.nih.gov/RxNav/APIs/RxClassAPIs.html  (WHO ATC classes)
 * Only existing medicines are skipped; nothing is ever overwritten or deleted.
 */
require("dotenv").config();
const pool = require("../src/config/db");

const BASE_URL = process.env.RXNAV_BASE_URL || "https://rxnav.nlm.nih.gov/REST";
const DRY_RUN = process.argv.includes("--dry-run");

// WHO ATC level-4 classes (single-ingredient classes only)
const CLASSES = [
    // Insulins and analogues
    { id: "A10AB", type: "Insulin" }, { id: "A10AC", type: "Insulin" },
    { id: "A10AD", type: "Insulin" }, { id: "A10AE", type: "Insulin" },
    // Other blood glucose lowering drugs
    { id: "A10BA", type: "Antidiabetic" }, { id: "A10BB", type: "Antidiabetic" },
    { id: "A10BF", type: "Antidiabetic" }, { id: "A10BG", type: "Antidiabetic" },
    { id: "A10BH", type: "Antidiabetic" }, { id: "A10BJ", type: "Antidiabetic" },
    { id: "A10BK", type: "Antidiabetic" }, { id: "A10BX", type: "Antidiabetic" },
    // Antihypertensives
    { id: "C02AB", type: "Antihypertensive" }, { id: "C02AC", type: "Antihypertensive" },
    { id: "C02CA", type: "Antihypertensive" }, { id: "C02DB", type: "Antihypertensive" },
    { id: "C07AA", type: "Antihypertensive" }, { id: "C07AB", type: "Antihypertensive" },
    { id: "C07AG", type: "Antihypertensive" }, { id: "C08CA", type: "Antihypertensive" },
    { id: "C08DA", type: "Antihypertensive" }, { id: "C08DB", type: "Antihypertensive" },
    { id: "C09AA", type: "Antihypertensive" }, { id: "C09CA", type: "Antihypertensive" },
    // Diuretics
    { id: "C03AA", type: "Diuretic" }, { id: "C03BA", type: "Diuretic" },
    { id: "C03CA", type: "Diuretic" }, { id: "C03DA", type: "Diuretic" }
];

const titleCase = (name) =>
    name.replace(/\b([a-z])([a-z]*)/gi, (_, first, rest) => first.toUpperCase() + rest.toLowerCase());

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchClassMembers(classId) {
    const url = `${BASE_URL}/rxclass/classMembers.json?classId=${classId}&relaSource=ATC&ttys=IN`;
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`HTTP ${response.status} for class ${classId}`);
    const json = await response.json();
    const members = json?.drugMemberGroup?.drugMember || [];
    return members.map((m) => m?.minConcept?.name).filter(Boolean);
}

async function main() {
    console.log(`Importing medicines from ${BASE_URL}${DRY_RUN ? "  (dry run)" : ""}`);

    // name -> type  (first class wins if a drug appears in several)
    const found = new Map();
    let failedClasses = 0;

    for (const cls of CLASSES) {
        try {
            const names = await fetchClassMembers(cls.id);
            for (const raw of names) {
                const name = titleCase(raw.trim());
                if (name.length >= 2 && name.length <= 150 && !found.has(name.toLowerCase())) {
                    found.set(name.toLowerCase(), { name, type: cls.type });
                }
            }
            console.log(`  ${cls.id}: ${names.length} medicine(s)`);
        } catch (error) {
            failedClasses++;
            console.warn(`  ${cls.id}: skipped (${error.message})`);
        }
        await sleep(120); // be polite to the public service
    }

    if (found.size === 0) {
        console.error("\nNo medicines could be downloaded. Check your internet connection and try again.");
        console.error("(The app still works: it uses the medicines already in your database.)");
        await pool.end();
        process.exit(1);
    }

    let added = 0;
    let existing = 0;
    for (const { name, type } of found.values()) {
        const [rows] = await pool.query(
            "SELECT medicine_id FROM medicines WHERE LOWER(medicine_name) = LOWER(?) LIMIT 1",
            [name]
        );
        if (rows.length > 0) { existing++; continue; }

        if (!DRY_RUN) {
            await pool.query(
                `INSERT INTO medicines (medicine_name, generic_name, medicine_type, description, usage_instructions)
                 VALUES (?, ?, ?, 'Imported from the NIH RxNorm/RxClass public service (WHO ATC classification).',
                         'Use only as prescribed by a qualified healthcare professional.')`,
                [name, name, type]
            );
        }
        added++;
    }

    console.log(`\nDone. ${DRY_RUN ? "Would add" : "Added"}: ${added}   Already in database: ${existing}` +
        (failedClasses ? `   Classes skipped: ${failedClasses}` : ""));
    await pool.end();
}

main().catch(async (error) => {
    console.error("Import failed:", error.message);
    try { await pool.end(); } catch { /* ignore */ }
    process.exit(1);
});
