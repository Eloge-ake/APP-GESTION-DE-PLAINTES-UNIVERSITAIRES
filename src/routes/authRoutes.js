const express = require('express');
const router = express.Router();
const db = require('../config/database');
const bcrypt = require('bcrypt');

const { cleanText } = require('../utils/text');
const { signToken } = require('../utils/token');
router.post('/inscription/etudiant', async (req, res) => {
    try {
        const nom = cleanText(req.body.nom);
        const prenom = cleanText(req.body.prenom);
        const email = cleanText(req.body.email).toLowerCase();
        const niveau = cleanText(req.body.niveau);
        const motDePasse = req.body.mot_de_passe;
        const idFiliere = Number(req.body.id_filiere);

        if (!nom || !prenom || !email || !niveau || !motDePasse || !Number.isInteger(idFiliere) || idFiliere <= 0) {
            return res.status(400).json({ message: 'Veuillez remplir correctement tous les champs.' });
        }
        if (!/^\S+@\S+\.\S+$/.test(email)) {
            return res.status(400).json({ message: 'Adresse email invalide.' });
        }
        if (motDePasse.length < 8) {
            return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 8 caractères.' });
        }

        const [existing] = await db.execute('SELECT id_etudiant FROM etudiants WHERE email = ?', [email]);
        if (existing.length) {
            return res.status(409).json({ message: 'Cette adresse email est déjà utilisée.' });
        }

        const [filiere] = await db.execute(`
            SELECT f.id_filiere, f.nom_filiere
            FROM filieres f WHERE f.id_filiere = ?
        `, [idFiliere]);
        if (!filiere.length) {
            return res.status(400).json({ message: 'Cette filière n’existe pas.' });
        }

        const hash = await bcrypt.hash(motDePasse, 10);
        const [result] = await db.execute(`
            INSERT INTO etudiants (nom, prenom, email, mot_de_passe, niveau, id_filiere)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [nom, prenom, email, hash, niveau, idFiliere]);

        const utilisateur = {
            id: result.insertId,
            nom,
            prenom,
            email,
            niveau,
            id_filiere: idFiliere,
            filiere: filiere[0].nom_filiere,
            role: 'etudiant'
        };

        res.status(201).json({
            message: 'Inscription réussie !',
            token: signToken({ id: result.insertId, role: 'etudiant', email }),
            utilisateur
        });
    } catch (error) {
        console.error('Erreur inscription:', error);
        res.status(500).json({ message: 'Une erreur est survenue lors de l’inscription.' });
    }
});

router.post('/connexion/etudiant', async (req, res) => {
    try {
        const email = cleanText(req.body.email).toLowerCase();
        const password = req.body.password;
        if (!email || !password) {
            return res.status(400).json({ message: 'Veuillez remplir tous les champs.' });
        }

        const [rows] = await db.execute(`
            SELECT e.id_etudiant, e.nom, e.prenom, e.email, e.mot_de_passe,
                   e.niveau, e.id_filiere, f.nom_filiere
            FROM etudiants e
            JOIN filieres f ON f.id_filiere = e.id_filiere
            WHERE e.email = ?
        `, [email]);

        if (!rows.length || !(await bcrypt.compare(password, rows[0].mot_de_passe))) {
            return res.status(401).json({ message: 'Email ou mot de passe incorrect.' });
        }

        const e = rows[0];
        const utilisateur = {
            id: e.id_etudiant,
            nom: e.nom,
            prenom: e.prenom,
            email: e.email,
            niveau: e.niveau,
            id_filiere: e.id_filiere,
            filiere: e.nom_filiere,
            role: 'etudiant'
        };

        res.json({
            message: 'Connexion réussie !',
            token: signToken({ id: e.id_etudiant, role: 'etudiant', email: e.email }),
            utilisateur
        });
    } catch (error) {
        console.error('Erreur connexion étudiant:', error);
        res.status(500).json({ message: 'Erreur lors de la connexion.' });
    }
});

router.post('/connexion', async (req, res) => {
    try {
        const email = cleanText(req.body.email).toLowerCase();
        const password = req.body.password;
        if (!email || !password) {
            return res.status(400).json({ message: 'Veuillez remplir tous les champs.' });
        }

        const [[students], [staff]] = await Promise.all([
            db.execute(`
                SELECT e.id_etudiant AS id, e.nom, e.prenom, e.email, e.mot_de_passe,
                       e.niveau, e.id_filiere, f.nom_filiere AS filiere, 'etudiant' AS role
                FROM etudiants e
                JOIN filieres f ON f.id_filiere=e.id_filiere
                WHERE e.email=?
            `, [email]),
            db.execute(`
                SELECT r.id_responsable AS id, r.nom, r.prenom, r.email, r.mot_de_passe,
                       r.role, r.id_filiere, f.nom_filiere AS filiere
                FROM responsables_pedagogiques r
                LEFT JOIN filieres f ON f.id_filiere=r.id_filiere
                WHERE r.email=?
            `, [email])
        ]);

        if (students.length && staff.length) {
            return res.status(409).json({ message: 'Cette adresse est associée à plusieurs comptes. Contactez l’administration.' });
        }

        const account = students[0] || staff[0];
        if (!account || !(await bcrypt.compare(password, account.mot_de_passe))) {
            return res.status(401).json({ message: 'Email ou mot de passe incorrect.' });
        }

        const { mot_de_passe, ...utilisateur } = account;
        res.json({
            message: 'Connexion réussie !',
            token: signToken({
                id: utilisateur.id,
                role: utilisateur.role,
                email: utilisateur.email,
                ...(utilisateur.role === 'responsable_filiere' ? { id_filiere: utilisateur.id_filiere } : {})
            }),
            utilisateur
        });
    } catch (error) {
        console.error('Erreur connexion:', error);
        res.status(500).json({ message: 'Erreur lors de la connexion.' });
    }
});

router.post('/connexion/responsable', async (req, res) => {
    try {
        const email = cleanText(req.body.email).toLowerCase();
        const password = req.body.password;
        if (!email || !password) {
            return res.status(400).json({ message: 'Veuillez remplir tous les champs.' });
        }

        const [rows] = await db.execute(`
            SELECT r.id_responsable, r.nom, r.prenom, r.email,
                   r.mot_de_passe, r.role, r.id_filiere,
                   f.nom_filiere
            FROM responsables_pedagogiques r
            LEFT JOIN filieres f ON f.id_filiere = r.id_filiere
            WHERE r.email = ?
        `, [email]);

        if (!rows.length || !(await bcrypt.compare(password, rows[0].mot_de_passe))) {
            return res.status(401).json({ message: 'Email ou mot de passe incorrect.' });
        }

        const r = rows[0];
        const utilisateur = {
            id: r.id_responsable,
            nom: r.nom,
            prenom: r.prenom,
            email: r.email,
            role: r.role,
            id_filiere: r.id_filiere,
            filiere: r.nom_filiere
        };

        res.json({
            message: 'Connexion réussie !',
            token: signToken({ id: r.id_responsable, role: r.role, email: r.email, id_filiere: r.id_filiere }),
            utilisateur
        });
    } catch (error) {
        console.error('Erreur connexion responsable:', error);
        res.status(500).json({ message: 'Erreur lors de la connexion.' });
    }
});


module.exports = router;
