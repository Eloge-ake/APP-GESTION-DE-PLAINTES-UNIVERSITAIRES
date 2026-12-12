require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = Number(process.env.PORT || 5000);
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.includes('remplacer_par')) {
    console.error('JWT_SECRET doit être défini dans le fichier .env');
    process.exit(1);
}

const db = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'gestion_plaintes',
    waitForConnections: true,
    connectionLimit: 10,
    charset: 'utf8mb4'
});

const allowedOrigins = (process.env.CORS_ORIGIN || '').split(',').map(value => value.trim()).filter(Boolean);
app.use(cors({ origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origine non autorisée par CORS.'));
} }));
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

async function checkDatabase() {
    const connection = await db.getConnection();
    try {
        await connection.ping();
        console.log('MySQL connection established');
    } finally {
        connection.release();
    }
}

function signToken(payload) {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: '2h' });
}

function auth(requiredRoles = null) {
    return (req, res, next) => {
        const [scheme, token] = (req.headers.authorization || '').split(' ');
        if (scheme !== 'Bearer' || !token) {
            return res.status(401).json({ message: 'Accès refusé. Connectez-vous.' });
        }

        try {
            const user = jwt.verify(token, JWT_SECRET);
            if (requiredRoles && !requiredRoles.includes(user.role)) {
                return res.status(403).json({ message: 'Accès interdit pour ce rôle.' });
            }
            req.user = user;
            next();
        } catch (error) {
            return res.status(401).json({ message: 'Token invalide ou expiré.' });
        }
    };
}

function cleanText(value) {
    return typeof value === 'string' ? value.trim() : '';
}

app.get('/api/health', async (req, res) => {
    try {
        await db.query('SELECT 1');
        res.json({ status: 'ok', database: 'gestion_plaintes' });
    } catch (error) {
        res.status(503).json({ status: 'database_unavailable' });
    }
});

app.get('/filieres', async (req, res) => {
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

app.post('/inscription/etudiant', async (req, res) => {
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

app.post('/connexion/etudiant', async (req, res) => {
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

app.post('/connexion', async (req, res) => {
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

app.post('/connexion/responsable', async (req, res) => {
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

app.get('/etudiant/page', auth(['etudiant']), async (req, res) => {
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

app.patch('/api/etudiant/profil', auth(['etudiant']), async (req, res) => {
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

app.post('/api/plaintes', auth(['etudiant']), async (req, res) => {
    try {
        const description = cleanText(req.body.description);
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

        const titre = description.length > 150 ? description.slice(0, 147) + '...' : description;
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

app.get('/api/plaintes/mes', auth(['etudiant']), async (req, res) => {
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

app.get('/responsable/page', auth(['responsable_filiere', 'administrateur']), async (req, res) => {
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

app.get('/api/responsable/plaintes', auth(['responsable_filiere']), async (req, res) => {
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

app.get('/api/admin/plaintes', auth(['administrateur']), async (req, res) => {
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

app.patch('/api/plaintes/:id/statut', auth(['responsable_filiere', 'administrateur']), async (req, res) => {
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
            WHERE p.id_plainte=?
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

async function startServer() {
    try {
        await checkDatabase();
        app.listen(PORT, () => console.log('Server ready at http://localhost:' + PORT));
    } catch (error) {
        console.error('Cannot start without a MySQL connection:', error.message);
        process.exitCode = 1;
        await db.end();
    }
}

startServer();
