const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { auth } = require('../middlewares/auth');
const { cleanText } = require('../utils/text');

router.get('/etudiant/page', auth(['etudiant']), async (req, res) => {
    const [rows] = await db.execute(`
        SELECT e.id_etudiant AS id, e.nom, e.prenom, e.email, e.niveau,
               e.id_filiere, f.nom_filiere AS filiere
        FROM etudiants e
        JOIN filieres f ON f.id_filiere = e.id_filiere
        WHERE e.id_etudiant = ?
    `, [req.user.id]);
    if (!rows.length) return res.status(404).json({ message: 'Étudiant introuvable.' });
    res.json({ message: 'Bienvenue sur ton espace étudiant !', utilisateur: { ...rows[0], role: 'etudiant' } });
});

router.patch('/api/etudiant/profil', auth(['etudiant']), async (req, res) => {
    try {
        const nom = cleanText(req.body.nom);
        const prenom = cleanText(req.body.prenom);
        const email = cleanText(req.body.email).toLowerCase();
        const niveau = cleanText(req.body.niveau);
        const idFiliere = Number(req.body.id_filiere);

        if (!nom || !prenom || !email || !niveau || !Number.isInteger(idFiliere) || idFiliere <= 0 ||
            nom.length > 100 || prenom.length > 100 || email.length > 150 || !/^\S+@\S+\.\S+$/.test(email)) {
            return res.status(400).json({ message: 'Tous les champs du profil sont obligatoires.' });
        }

        const [duplicate] = await db.execute('SELECT id_etudiant FROM etudiants WHERE email = ? AND id_etudiant <> ?', [email, req.user.id]);
        if (duplicate.length) return res.status(409).json({ message: 'Cette adresse email est déjà utilisée.' });

        const [filiere] = await db.execute('SELECT id_filiere FROM filieres WHERE id_filiere = ?', [idFiliere]);
        if (!filiere.length) return res.status(400).json({ message: 'Filière invalide.' });

        await db.execute(`
            UPDATE etudiants SET nom=?, prenom=?, email=?, niveau=?, id_filiere=?
            WHERE id_etudiant=?
        `, [nom, prenom, email, niveau, idFiliere, req.user.id]);

        res.json({ message: 'Profil mis à jour avec succès.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur lors de la modification du profil.' });
    }
});


module.exports = router;



