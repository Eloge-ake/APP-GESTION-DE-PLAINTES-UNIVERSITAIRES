const express = require('express');
const router = express.Router();
const db = require('../config/database');



router.get('/api/health', async (req, res) => {
    try {
        await db.query('SELECT 1');
        res.json({ status: 'ok', database: 'gestion_plaintes' });
    } catch (error) {
        res.status(503).json({ status: 'database_unavailable' });
    }
});

router.get('/filieres', async (req, res) => {
    try {
        const [filieres] = await db.execute(`
            SELECT f.id_filiere, f.nom_filiere, f.code_filiere,
                   d.nom_domaine
            FROM filieres f
            JOIN domaines_pedagogiques d ON d.id_domaine = f.id_domaine
            ORDER BY f.nom_filiere
        `);
        res.json(filieres);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur lors du chargement des filières.' });
    }
});


module.exports = router;



