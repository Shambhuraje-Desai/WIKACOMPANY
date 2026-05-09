// backend/config/db.js
const sql = require('mssql');
require('dotenv').config();

const config = {
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    server: process.env.DB_SERVER, // This should now be JUST '103.205.65.214'
    database: process.env.DB_NAME,
    
    // ⚠️ WE ADD THE PORT HERE SEPARATELY ⚠️
    port: 2499, 
    
    options: {
        encrypt: false,               // Required for IP connections
        trustServerCertificate: true, // Required for IP connections
        enableArithAbort: true,
        connectTimeout: 30000,        // 30 seconds
        
        // This helps if the server is old
        cryptoCredentialsDetails: {
            minVersion: 'TLSv1'
        }
    }
};

const poolPromise = new sql.ConnectionPool(config)
    .connect()
    .then(pool => {
        console.log(`✅ Connected to Database at ${config.server}:${config.port}`);
        return pool;
    })
    .catch(err => {
        console.error('❌ Database Connection Failed!', err);
        process.exit(1);
    });

module.exports = {
    sql,
    poolPromise
};