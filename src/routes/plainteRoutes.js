const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { auth } = require('../middlewares/auth');
const { cleanText } = require('../utils/text');

router.post('/api/plaintes', auth(['etudiant']), async (req, res) => {
    try {
        const titre = cleanText(req.body.titre);
        const description = cleanText(req.body.description);
        if (!titre) return res.status(400).json({ message: 'Veuillez préciser l’objet de votre plainte.' });
        if (titre.length > 150) return res.status(400).json({ message: 'L’objet ne peut pas dépasser 150 caractères.' });
        if (!description) return res.status(400).json({ message: 'Veuillez écrire votre plainte.' });
        if (description.length > 5000) return res.status(400).json({ message: 'La plainte est trop longue.' });

        const [student] = await db.execute(`
            SELECT e.id_etudiant, e.id_filiere, f.nom_filiere, r.id_responsable
            FROM etudiants e
            JOIN filieres f ON f.id_filiere=e.id_filiere
            LEFT JOIN responsables_pedagogiques r
                ON r.id_filiere=e.id_filiere AND r.role='responsable_filiere'
            WHERE e.id_etudiant=?
        `, [req.user.id]);
        if (!student.length) return res.status(404).json({ message: 'Étudiant introuvable.' });
        if (!student[0].id_responsable) {
            return res.status(409).json({ message: 'Aucun responsable n’est affecté à votre filière.' });
        }

        const [result] = await db.execute(`
            INSERT INTO plaintes (titre, description, statut, id_etudiant, id_filiere)
            VALUES (?, ?, 'en_attente', ?, ?)
        `, [titre, description, req.user.id, student[0].id_filiere]);

        res.status(201).json({
            message: `Plainte envoyée au responsable de la filière ${student[0].nom_filiere}.`,
            id_plainte: result.insertId,
            statut: 'en_attente'
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur lors de l’envoi de la plainte.' });
    }
});

router.get('/api/plaintes/mes', auth(['etudiant']), async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT p.id_plainte, p.titre, p.description, p.date_depot,
                   p.statut, p.reponse,
                   f.nom_filiere
            FROM plaintes p
            JOIN filieres f ON f.id_filiere=p.id_filiere
            WHERE p.id_etudiant=? AND p.est_supprimee=FALSE
            ORDER BY p.date_depot DESC
        `, [req.user.id]);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: 'Erreur lors du chargement de l’historique.' });
    }
});


module.exports = router;
