    const { Pool } = require('pg');
    require('dotenv').config();

    const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
    ssl: { rejectUnauthorized: false } // <--- importante para RDS
    });

    pool.on('connect', () => {
    console.log('✅ Conectado a PostgreSQL en AWS RDS');
    });

    module.exports = pool;
