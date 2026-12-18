const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { auth } = require('../middlewares/auth');
const { cleanText } = require('../utils/text');

router.get('/responsable/page', auth(['responsable_filiere', 'administrateur']), async (req, res) => {
    const [rows] = await db.execute(`
        SELECT r.id_responsable AS id, r.nom, r.prenom, r.email,
               r.role, r.id_filiere, f.nom_filiere AS filiere
        FROM responsables_pedagogiques r
        LEFT JOIN filieres f ON f.id_filiere=r.id_filiere
        WHERE r.id_responsable=?
    `, [req.user.id]);
    if (!rows.length) return res.status(404).json({ message: 'Compte introuvable.' });
    res.json({ message: 'Bienvenue dans votre espace de gestion !', utilisateur: rows[0] });
});

router.get('/api/responsable/plaintes', auth(['responsable_filiere']), async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT p.id_plainte, p.titre, p.description, p.date_depot,
                   p.statut, p.reponse, f.nom_filiere
            FROM plaintes p
            JOIN filieres f ON f.id_filiere=p.id_filiere
            WHERE p.id_filiere=? AND p.est_supprimee=FALSE
            ORDER BY p.date_depot DESC
        `, [req.user.id_filiere]);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: 'Erreur lors du chargement des plaintes.' });
    }
});

router.get('/api/admin/plaintes', auth(['administrateur']), async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT p.id_plainte, p.titre, p.description, p.date_depot,
                   p.statut, p.reponse,
                   e.id_etudiant, e.nom AS etudiant_nom,
                   e.prenom AS etudiant_prenom, e.email AS etudiant_email,
                   e.niveau, f.id_filiere, f.nom_filiere
            FROM plaintes p
            JOIN etudiants e ON e.id_etudiant=p.id_etudiant
            JOIN filieres f ON f.id_filiere=p.id_filiere
            WHERE p.est_supprimee=FALSE
            ORDER BY p.date_depot DESC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: 'Erreur lors du chargement des plaintes.' });
    }
});

router.delete('/api/admin/plaintes/:id', auth(['administrateur']), async (req, res) => {
    try {
        const idPlainte = Number(req.params.id);
        if (!Number.isInteger(idPlainte) || idPlainte <= 0) {
            return res.status(400).json({ message: 'Identifiant de plainte invalide.' });
        }

        const [result] = await db.execute(`
            UPDATE plaintes
            SET est_supprimee=TRUE
            WHERE id_plainte=? AND est_supprimee=FALSE
        `, [idPlainte]);

        if (!result.affectedRows) {
            return res.status(404).json({ message: 'Plainte introuvable.' });
        }

        res.json({ message: 'Plainte supprimée des espaces de gestion.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur lors de la suppression de la plainte.' });
    }
});

router.patch('/api/plaintes/:id/statut', auth(['responsable_filiere', 'administrateur']), async (req, res) => {
    try {
        const idPlainte = Number(req.params.id);
        const statut = cleanText(req.body.statut);
        const reponse = cleanText(req.body.reponse);
        const allowed = ['en_attente', 'en_cours', 'traitee', 'rejetee'];
        if (!allowed.includes(statut)) return res.status(400).json({ message: 'Statut invalide.' });
        if (!Number.isInteger(idPlainte) || idPlainte <= 0 || reponse.length > 5000) {
            return res.status(400).json({ message: 'Données de mise à jour invalides.' });
        }

        let sql = `
            SELECT p.id_plainte
            FROM plaintes p
            WHERE p.id_plainte=? AND p.est_supprimee=FALSE
        `;
        const params = [idPlainte];
        if (req.user.role === 'responsable_filiere') {
            sql += ' AND p.id_filiere=?';
            params.push(req.user.id_filiere);
        }

        const [found] = await db.execute(sql, params);
        if (!found.length) return res.status(404).json({ message: 'Plainte introuvable ou hors de votre filière.' });

        await db.execute(`
            UPDATE plaintes SET statut=?, reponse=? WHERE id_plainte=?
        `, [statut, reponse || null, idPlainte]);
        res.json({ message: 'Plainte mise à jour avec succès.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Erreur lors de la mise à jour.' });
    }
});


module.exports = router;



