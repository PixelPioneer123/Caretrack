
const app = require("./src/app"); //importing express application 
const pool = require("./src/config/db");//importing sql connection pool 

const PORT = process.env.PORT || 5000;

// Test MySQL connection before starting the server
async function startServer() {
    try {
        const connection = await pool.getConnection();

        console.log("MySQL database connected successfully!");

        connection.release();

        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Database connection failed:", error.message);
        process.exit(1);
    }
}

startServer();
