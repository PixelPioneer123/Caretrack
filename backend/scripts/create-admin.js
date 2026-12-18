
const bcrypt = require("bcrypt");
const readline = require("readline");
const pool = require("../src/config/db");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const ask = (question) =>
    new Promise(resolve => rl.question(question, resolve));

async function createAdmin() {
    try {
        const name = (await ask("Admin full name: ")).trim();
        const email = (await ask("Admin email: ")).trim().toLowerCase();
        const password = await ask("Admin password: ");

        if (!name || !email || password.length < 8 || password.length > 72) {
            throw new Error("Enter a name, valid email and password of 8-72 characters.");
        }

        const hash = await bcrypt.hash(password, 10);

        const [existing] = await pool.query(
            "SELECT user_id, role FROM users WHERE email = ?",
            [email]
        );

        if (existing.length > 0) {
            if (existing[0].role !== "admin") {
                throw new Error("This email belongs to a non-admin account. Cannot promote it using this script.");
            }

            await pool.query(
                `UPDATE users
                 SET full_name = ?, password_hash = ?, account_status = 'active'
                 WHERE user_id = ?`,
                [name, hash, existing[0].user_id]
            );

            console.log("Admin account password updated successfully.");
        } else {
            await pool.query(
                `INSERT INTO users
                 (full_name, email, password_hash, role, account_status)
                 VALUES (?, ?, ?, 'admin', 'active')`,
                [name, email, hash]
            );

            console.log("Admin account created successfully.");
        }

    } catch (error) {
        console.error("Error:", error.message);
    } finally {
        rl.close();
        await pool.end();
    }
}

createAdmin();
