
const mysql = require("mysql2/promise");
require("dotenv").config();

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,

    allowPublicKeyRetrieval: true //This option permits the MySQL client to retrieve the server's public key during authentication. It is acceptable as a local development workaround, but use TLS or a trusted server key in production.

});

module.exports = pool;
