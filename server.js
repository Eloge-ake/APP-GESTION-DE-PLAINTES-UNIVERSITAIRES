const express = require('express')
const cors = require('cors')
const path = require('path')
const mysql = require('mysql2/promise')
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express()
const SECRET_KEY = "ma_cle_secrete_tres_longue";


app.use(express.json())
app.use(cors())
app.use(express.static(path.join(__dirname, 'public')))



const db = mysql.createPool({
    host : 'localhost',
    user : 'root',
    password : '',
    database : 'bd_app_gestion_plaintes'
})


// Vérifier la connexion à la base
db.getConnection().then(connection => {
    console.log("Connexion MySQL réussie");
    connection.release();
})
.catch(erreur => {
    console.error("Erreur MySQL :", erreur.message);
});


//Envoi des filières vers le frontend
app.get('/filieres', async (req, res) => {

    try {

        const sql = `
            SELECT id_filiere, nom_filiere
            FROM filieres
            ORDER BY nom_filiere ASC
        `;

        const [result] = await db.query(sql);

        res.status(200).json(result);

    } catch (error) {

        console.error("Erreur :", error);

        res.status(500).json({
            message: "Erreur lors de la récupération des filières"
        });

    }

});



app.post("/inscription/etudiant", async (req, res) => {

    try {

        // 1. Récupérer les données
        const {
            nom,
            prenom,
            email,
            niveau,
            mot_de_passe,
            id_filiere
        } = req.body;

        const filiereId = Number(id_filiere);

        // 2. Vérifier les champs
        if (
            !nom?.trim() ||
            !prenom?.trim() ||
            !email?.trim() ||
            !niveau?.trim() ||
            !mot_de_passe ||
            !Number.isInteger(filiereId) ||
            filiereId <= 0
        ) {
            return res.status(400).json({
                message: "Veuillez remplir correctement tous les champs."
            });
        }

        // 3. Vérifier si l'email existe déjà
        const [emailExistant] = await db.execute(
            "SELECT id_etudiant FROM etudiants WHERE email = ?",
            [email.trim()]
        );

        if (emailExistant.length > 0) {
            return res.status(409).json({
                message: "Cette adresse email est déjà utilisée."
            });
        }

        // 4. Vérifier si la filière existe
        const [filieres] = await db.execute(
            "SELECT id_filiere FROM filieres WHERE id_filiere = ?",
            [filiereId]
        );

        if (filieres.length === 0) {
            return res.status(400).json({
                message: "Cette filière n'existe pas."
            });
        }

        // 5. Hacher le mot de passe
        const motDePasseHash = await bcrypt.hash(
            mot_de_passe,
            10
        );

        // 6. Enregistrer l'étudiant
        const sql = `
            INSERT INTO etudiants
            (nom, prenom, email, niveau, mot_de_passe, id_filiere)
            VALUES (?, ?, ?, ?, ?, ?)
        `;

        const [result] = await db.execute(sql, [
            nom.trim(),
            prenom.trim(),
            email.trim(),
            niveau.trim(),
            motDePasseHash,
            filiereId
        ]);

        // 7. Générer le JWT
        const token = jwt.sign(
            {
                id: result.insertId,
                email: email.trim()
            },
            SECRET_KEY,
            {
                expiresIn: "2h"
            }
        );

        // 8. Répondre au frontend
        return res.status(201).json({

            message: "Inscription réussie !",

            token: token,

            utilisateur: {
                id: result.insertId,
                email: email.trim()
            }

        });

    } catch (error) {

        console.error("Erreur inscription :", error);

        return res.status(500).json({
            message: "Une erreur est survenue lors de l'inscription."
        });

    }

});




app.post("/connexion/etudiant", async (req, res) => {

    try {

        // 1. Récupérer les données
        const { email, password } = req.body;

        // 2. Vérifier les champs
        if (!email?.trim() || !password) {
            return res.status(400).json({
                message: "Veuillez remplir tous les champs."
            });
        }

        // 3. Rechercher l'étudiant
        const [etudiants] = await db.execute(
            `SELECT id_etudiant, nom, prenom, email, mot_de_passe
             FROM etudiants
             WHERE email = ?`,
            [email.trim()]
        );

        // 4. Vérifier si l'étudiant existe
        if (etudiants.length === 0) {
            return res.status(401).json({
                message: "Email ou mot de passe incorrect."
            });
        }

        const etudiant = etudiants[0];

        // 5. Comparer les mots de passe
        const motDePasseCorrect = await bcrypt.compare(
            password,
            etudiant.mot_de_passe
        );

        if (!motDePasseCorrect) {
            return res.status(401).json({
                message: "Email ou mot de passe incorrect."
            });
        }

        // 6. Générer le token
        const token = jwt.sign(
            {
                id: etudiant.id_etudiant,
                email: etudiant.email
            },
            SECRET_KEY,
            {
                expiresIn: "2h"
            }
        );

        // 7. Répondre au frontend
        return res.status(200).json({

            message: "Connexion réussie !",

            token: token,

            utilisateur: {
                id: etudiant.id_etudiant,
                nom: etudiant.nom,
                prenom: etudiant.prenom,
                email: etudiant.email
            }

        });

    } catch (error) {

        console.error("Erreur connexion :", error);

        return res.status(500).json({
            message: "Erreur lors de la connexion."
        });

    }

});




app.post("/connexion/responsable", async (req, res) => {

    try {

        // 1. Récupérer les données
        const { email, password } = req.body;

        // 2. Vérifier les champs
        if (!email?.trim() || !password) {

            return res.status(400).json({
                message: "Veuillez remplir tous les champs."
            });

        }

        // 3. Rechercher le responsable
        const [responsables] = await db.execute(
            `SELECT id_responsable, nom, prenom,
                    email, mot_de_passe
             FROM responsables_pedagogiques
             WHERE email = ?`,
            [email.trim()]
        );

        // 4. Vérifier son existence
        if (responsables.length === 0) {

            return res.status(401).json({
                message: "Email ou mot de passe incorrect."
            });

        }

        const responsable = responsables[0];

        // 5. Vérifier si le compte est actif
        // if (responsable.actif !== 1) {

        //     return res.status(403).json({
        //         message: "Votre compte est désactivé."
        //     });

        // }

        // 6. Vérifier le mot de passe
        const motDePasseCorrect = await bcrypt.compare(
            password,
            responsable.mot_de_passe
        );

        if (!motDePasseCorrect) {

            return res.status(401).json({
                message: "Email ou mot de passe incorrect."
            });

        }

        // 7. Générer le JWT
        const token = jwt.sign(
            {
                id: responsable.id_responsable,
                email: responsable.email,
                // role: "responsable_pedagogique"
            },
            SECRET_KEY,
            {
                expiresIn: "2h"
            }
        );

        // 8. Répondre au frontend
        return res.status(200).json({

            message: "Connexion réussie !",

            token: token,

            utilisateur: {
                id: responsable.id_responsable,
                nom: responsable.nom,
                prenom: responsable.prenom,
                email: responsable.email,
                // role: "responsable_pedagogique"
            }

        });

    } catch (error) {

        console.error("Erreur connexion responsable :", error);

        return res.status(500).json({
            message: "Erreur lors de la connexion."
        });

    }

});








function verifierTokenEtudiant(req, res, next) {

    console.log("Middleware appelé !");

    const authorization = req.headers.authorization;

    console.log("Authorization :", authorization);

    // const authorization = req.headers.authorization;

    if (!authorization) {
        return res.status(401).json({
            message: "Accès refusé. Connectez-vous."
        });
    }

    const token = authorization.split(" ")[1];

    try {

        const etudiant = jwt.verify(token, SECRET_KEY);

        req.etudiant = etudiant;

        next();

    } catch (error) {

        return res.status(401).json({
            message: "Token invalide ou expiré."
        });

    }

}



app.get("/etudiant/page", verifierTokenEtudiant, (req, res) => {

    res.json({
        message: "Bienvenue sur ton espace étudiant !",
        etudiant: req.etudiant
    });

});








function verifierTokenResponsable(req, res, next) {

    console.log("Middleware appelé !");

    const authorization = req.headers.authorization;

    console.log("Authorization :", authorization);

    // const authorization = req.headers.authorization;

    if (!authorization) {
        return res.status(401).json({
            message: "Accès refusé. Connectez-vous."
        });
    }

    const token = authorization.split(" ")[1];

    try {

        const responsable = jwt.verify(token, SECRET_KEY);

        req.responsable = responsable;

        next();

    } catch (error) {

        return res.status(401).json({
            message: "Token invalide ou expiré."
        });

    }

}

app.get("/responsable/page", verifierTokenResponsable,
    (req, res) => {

        res.status(200).json({

            message: "Bienvenue dans votre espace responsable pédagogique !",

            responsable: req.responsable

        });

    }
);



app.listen(5000, () => {
    console.log(`Serveur lancé sur http://localhost:5000`);
});
