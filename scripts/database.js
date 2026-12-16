require('dotenv').config();

const fs = require('node:fs/promises');
const path = require('node:path');
const mysql = require('mysql2/promise');

const command = process.argv[2];
const scripts = {
    init: 'schema.sql'
};

async function main() {
    const fileName = scripts[command];
    if (!fileName) {
        throw new Error('Usage : node scripts/database.js init');
    }
    if (command === 'init' && (process.env.DB_NAME || 'gestion_plaintes') !== 'gestion_plaintes') {
        throw new Error('database/schema.sql crée la base gestion_plaintes. Utilisez DB_NAME=gestion_plaintes pour cette initialisation.');
    }
    const sql = await fs.readFile(path.join(__dirname, '..', 'database', fileName), 'utf8');
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || '127.0.0.1',
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        charset: 'utf8mb4',
        multipleStatements: true
    });

    try {
        await connection.query(sql);
        console.log('Base gestion_plaintes initialisée.');
    } finally {
        await connection.end();
    }
}

main().catch(error => {
    console.error(`Échec de l’opération base de données : ${error.message}`);
    process.exitCode = 1;
});
