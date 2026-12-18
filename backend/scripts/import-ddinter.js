/**
 * Import drug-drug interaction rules from DDInter CSV files into `drug_interactions`.
 *
 *   npm run import-ddinter -- --dry-run          preview only, nothing is changed
 *   npm run import-ddinter                       import
 *
 * Options
 *   --dir <folder>             where the CSV files are          (default: backend/data/ddinter)
 *   --min-severity <level>     minor | moderate | major         (default: moderate)
 *   --remove-unsourced         delete older rules that have no source (e.g. hand-written demo rows)
 *   --source "<text>"          label stored in the `source` column (default: DDInter)
 *
 * Only pairs where BOTH drugs exist in your `medicines` table are imported.
 * Rules that a person has already reviewed (reviewed_by is filled in) are never changed.
 * Run database/13_drug_interaction_source.sql first.
 *
 * DDInter data is CC BY-NC-SA 4.0: non-commercial use, give credit (see data/ddinter/README.txt).
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const pool = require("../src/config/db");

// ---------------- options ----------------
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name, fallback) => {
    const i = args.indexOf(name);
    return i !== -1 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const DRY_RUN = flag("--dry-run");
const REMOVE_UNSOURCED = flag("--remove-unsourced");
const DIR = path.resolve(option("--dir", path.join(__dirname, "..", "data", "ddinter")));
const MIN_SEVERITY = option("--min-severity", "moderate").toLowerCase();
const SOURCE = option("--source", "DDInter");

const RANK = { minor: 1, moderate: 2, major: 3 };
if (!RANK[MIN_SEVERITY]) {
    console.error("--min-severity must be minor, moderate or major.");
    process.exit(1);
}

// DDInter level -> our severity (anything else, e.g. "Unknown", is skipped)
const LEVEL_TO_SEVERITY = { major: "major", moderate: "moderate", minor: "minor" };

// Patient-friendly text. DDInter's CSV has no explanation text, so it is generated from the level.
const RECOMMENDATION = {
    major: "Do not stop either medicine on your own. Talk to your doctor or pharmacist soon about taking these together.",
    moderate: "These medicines may need extra monitoring when taken together. Ask your doctor or pharmacist about it.",
    minor: "This is usually a minor interaction. Mention it to your doctor or pharmacist at your next visit."
};

// Other names DDInter may use for a medicine in your list (normalised, lower case)
const EXTRA_NAMES = {
    "insulin regular": ["insulin human", "human insulin", "insulin human regular"],
    "insulin isophane": ["insulin human isophane", "isophane insulin", "nph insulin"],
    "hydrochlorothiazide": ["hydrochlorothiazide"],
    "glibenclamide": ["glyburide"],
    "furosemide": ["frusemide"]
};

// ---------------- helpers ----------------
const norm = (s) =>
    String(s || "").toLowerCase().replace(/\(.*?\)/g, " ").replace(/[^a-z0-9+ ]+/g, " ").replace(/\s+/g, " ").trim();

// Small RFC-4180 CSV parser (handles quotes, commas inside quotes, CRLF and a BOM).
function parseCsv(text) {
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    const rows = [];
    let row = [], field = "", inQuotes = false;
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (inQuotes) {
            if (ch === '"') {
                if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
            } else field += ch;
        } else if (ch === '"') inQuotes = true;
        else if (ch === ",") { row.push(field); field = ""; }
        else if (ch === "\n" || ch === "\r") {
            if (ch === "\r" && text[i + 1] === "\n") i++;
            row.push(field); field = "";
            if (row.length > 1 || row[0] !== "") rows.push(row);
            row = [];
        } else field += ch;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows;
}

async function main() {
    console.log(`DDInter import  ${DRY_RUN ? "(DRY RUN - nothing will be changed)" : ""}`);
    console.log(`Folder: ${DIR}`);
    console.log(`Minimum severity: ${MIN_SEVERITY}\n`);

    if (!fs.existsSync(DIR)) {
        console.error(`Folder not found: ${DIR}\nCreate it and put the DDInter CSV files inside (see data/ddinter/README.txt).`);
        process.exit(1);
    }
    const files = fs.readdirSync(DIR).filter((f) => f.toLowerCase().endsWith(".csv")).sort();
    if (files.length === 0) {
        console.error("No .csv files found in that folder. Download them from the DDInter website first (see data/ddinter/README.txt).");
        process.exit(1);
    }

    // Is the database ready?
    const [cols] = await pool.query(
        "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'drug_interactions'"
    );
    const colNames = cols.map((c) => c.COLUMN_NAME);
    if (!["source", "reviewed_by", "reviewed_at"].every((c) => colNames.includes(c))) {
        console.error("The drug_interactions table needs the new columns. Run database/13_drug_interaction_source.sql first.");
        process.exit(1);
    }

    // Your medicines, indexed by every name we can match
    const [medicines] = await pool.query("SELECT medicine_id, medicine_name, generic_name FROM medicines");
    const byName = new Map();
    for (const m of medicines) {
        const names = new Set([norm(m.medicine_name), norm(m.generic_name)]);
        for (const alt of EXTRA_NAMES[norm(m.medicine_name)] || []) names.add(norm(alt));
        names.forEach((n) => { if (n && !byName.has(n)) byName.set(n, m); });
    }
    console.log(`Medicines in your database: ${medicines.length}`);

    // Read the CSV files
    const levelCounts = {};
    const unmapped = {};
    const pairs = new Map(); // "id1_id2" -> best pair
    const matchedMedicineIds = new Set();
    let rowsRead = 0, bothMatched = 0, belowMin = 0;

    for (const file of files) {
        const rows = parseCsv(fs.readFileSync(path.join(DIR, file), "utf8"));
        if (rows.length < 2) { console.log(`  ${file}: empty, skipped`); continue; }
        const header = rows[0].map((h) => h.trim().toLowerCase());
        const a = header.indexOf("drug_a"), b = header.indexOf("drug_b"), l = header.indexOf("level");
        if (a === -1 || b === -1 || l === -1) {
            console.log(`  ${file}: skipped (expected columns Drug_A, Drug_B, Level; found: ${rows[0].join(", ")})`);
            continue;
        }
        let used = 0;
        for (const r of rows.slice(1)) {
            rowsRead++;
            const level = String(r[l] || "").trim().toLowerCase();
            levelCounts[level || "(empty)"] = (levelCounts[level || "(empty)"] || 0) + 1;

            const mA = byName.get(norm(r[a]));
            const mB = byName.get(norm(r[b]));
            if (!mA || !mB || mA.medicine_id === mB.medicine_id) continue;
            bothMatched++;
            matchedMedicineIds.add(mA.medicine_id); matchedMedicineIds.add(mB.medicine_id);

            const severity = LEVEL_TO_SEVERITY[level];
            if (!severity) { unmapped[level || "(empty)"] = (unmapped[level || "(empty)"] || 0) + 1; continue; }
            if (RANK[severity] < RANK[MIN_SEVERITY]) { belowMin++; continue; }

            const [first, second] = mA.medicine_id < mB.medicine_id ? [mA, mB] : [mB, mA];
            const key = `${first.medicine_id}_${second.medicine_id}`;
            const existing = pairs.get(key);
            if (!existing || RANK[severity] > RANK[existing.severity]) {
                pairs.set(key, { first, second, severity });
            }
            used++;
        }
        console.log(`  ${file}: ${rows.length - 1} rows, ${used} usable pair rows`);
    }

    console.log(`\nRows read: ${rowsRead}`);
    console.log("Levels found:", JSON.stringify(levelCounts));
    if (Object.keys(unmapped).length) console.log("Skipped (level not Major/Moderate/Minor):", JSON.stringify(unmapped));
    console.log(`Pairs where both medicines are in your list: ${bothMatched}`);
    console.log(`Skipped because below the minimum severity: ${belowMin}`);
    console.log(`Unique interaction rules to import: ${pairs.size}`);

    // Medicines that never appeared in DDInter under any name (check spelling / add EXTRA_NAMES)
    const unmatched = medicines.filter((m) => !matchedMedicineIds.has(m.medicine_id)).map((m) => m.medicine_name);
    if (unmatched.length) {
        console.log(`\nMedicines with no interaction found in these files (${unmatched.length}):`);
        console.log("  " + unmatched.join(", "));
        console.log("  (Normal for many medicines. If an important one is missing, check how DDInter spells it.)");
    }

    // Compare with what is already stored
    const [existingRows] = await pool.query(
        "SELECT interaction_id, medicine_id_1, medicine_id_2, severity, source, reviewed_by FROM drug_interactions"
    );
    const existingByKey = new Map(existingRows.map((r) => [`${r.medicine_id_1}_${r.medicine_id_2}`, r]));

    let inserted = 0, updated = 0, keptReviewed = 0, unchanged = 0;
    const shown = [];

    if (!DRY_RUN) await pool.query("START TRANSACTION");
    try {
        for (const [key, p] of pairs) {
            const old = existingByKey.get(key);
            const description = `DDInter lists a ${p.severity} interaction between ${p.first.medicine_name} and ${p.second.medicine_name}.`;
            const recommendation = RECOMMENDATION[p.severity];

            if (!old) {
                if (!DRY_RUN) {
                    await pool.query(
                        `INSERT INTO drug_interactions (medicine_id_1, medicine_id_2, severity, description, recommendation, source)
                         VALUES (?, ?, ?, ?, ?, ?)`,
                        [p.first.medicine_id, p.second.medicine_id, p.severity, description, recommendation, SOURCE]
                    );
                }
                inserted++;
                if (shown.length < 40) shown.push(`  + ${p.severity.padEnd(8)} ${p.first.medicine_name} + ${p.second.medicine_name}`);
            } else if (old.reviewed_by) {
                keptReviewed++;   // a person checked this rule: never overwrite it
            } else if (old.severity === p.severity && old.source === SOURCE) {
                unchanged++;
            } else {
                if (!DRY_RUN) {
                    await pool.query(
                        "UPDATE drug_interactions SET severity = ?, description = ?, recommendation = ?, source = ? WHERE interaction_id = ?",
                        [p.severity, description, recommendation, SOURCE, old.interaction_id]
                    );
                }
                updated++;
                if (shown.length < 40) shown.push(`  ~ ${p.severity.padEnd(8)} ${p.first.medicine_name} + ${p.second.medicine_name}  (was ${old.severity}, ${old.source || "no source"})`);
            }
        }

        // Rules with no source and not touched above (e.g. hand-written demo rows)
        const touched = new Set(pairs.keys());
        const leftovers = existingRows.filter((r) => !r.reviewed_by && (!r.source || /^demo/i.test(r.source)) && !touched.has(`${r.medicine_id_1}_${r.medicine_id_2}`));
        let removed = 0;
        if (REMOVE_UNSOURCED && leftovers.length) {
            for (const r of leftovers) {
                if (!DRY_RUN) await pool.query("DELETE FROM drug_interactions WHERE interaction_id = ?", [r.interaction_id]);
                removed++;
            }
        }

        if (!DRY_RUN) await pool.query("COMMIT");

        if (shown.length) console.log("\nChanges" + (pairs.size > shown.length ? " (first 40)" : "") + ":\n" + shown.join("\n"));
        console.log(`\n${DRY_RUN ? "Would insert" : "Inserted"}: ${inserted}   ${DRY_RUN ? "Would update" : "Updated"}: ${updated}   Unchanged: ${unchanged}   Kept (already reviewed): ${keptReviewed}`);
        if (leftovers.length) {
            console.log(REMOVE_UNSOURCED
                ? `${DRY_RUN ? "Would remove" : "Removed"} ${removed} rule(s) with no source.`
                : `${leftovers.length} older rule(s) have no DDInter source (hand-written demo data). Add --remove-unsourced to delete them.`);
        }
        console.log("\nNext: have a pharmacist or doctor review the rules, then record it, e.g.");
        console.log("  UPDATE drug_interactions SET reviewed_by='Dr. Name', reviewed_at=CURDATE() WHERE interaction_id IN (...);");
        console.log("\nCredit DDInter in your report (CC BY-NC-SA 4.0). See data/ddinter/README.txt.");
    } catch (error) {
        if (!DRY_RUN) await pool.query("ROLLBACK");
        throw error;
    }
    await pool.end();
}

main().catch(async (error) => {
    console.error("Import failed:", error.message);
    try { await pool.end(); } catch { /* ignore */ }
    process.exit(1);
});
