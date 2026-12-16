require('dotenv').config();

const app = require('./app');
const db = require('./config/database');

const PORT = Number(process.env.PORT || 5000);
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.includes('remplacer_par')) {
    console.error('JWT_SECRET doit être défini dans le fichier .env');
    process.exit(1);
}

async function startServer() {
    try {
        const connection = await db.getConnection();
        try {
            await connection.ping();
            console.log('MySQL connection established');
        } finally {
            connection.release();
        }

        app.listen(PORT, () => console.log(`Server ready at http://localhost:${PORT}`));
    } catch (error) {
        console.error('Cannot start without a MySQL connection:', error.message);
        process.exitCode = 1;
        await db.end();
    }
}

startServer();
