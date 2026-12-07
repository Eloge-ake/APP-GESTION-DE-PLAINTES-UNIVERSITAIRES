const express = require('express')
const cors = require('cors')
const mysql = require('mysql2/promise')

const app = express()

app.use(express.json())
app.use(cors())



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

        const {nom, prenom, email, niveau, mot_de_passe, id_filiere} = req.body
        const filiereId = Number(id_filiere)

        if (
            !nom ||
            !prenom ||
            !email ||
            !niveau ||
            !mot_de_passe ||
            !Number.isInteger(filiereId) ||
            filiereId <= 0
        ) {
            return res.status(400).json({
                message: "Veuillez remplir correctement tous les champs."
            });
        }

        //Vérifier que l'email existe
        // const [emailEtudiant] = await db.query(
        //     "SELECT email FROM etudiants WHERE email = ?",
        //     [email]
        // );

        // if (emailEtudiant.length > 0) {
        //     return res.status(400).json({
        //         message: "Cet email est déja utilisé."
        //     });
        // }

        //Vérifier que la filière existe
        const [filieres] = await db.query(
            "SELECT id_filiere FROM filieres WHERE id_filiere = ?",
            [id_filiere]
        );

        if (filieres.length === 0) {
            return res.status(400).json({
                message: "Cette filière n'existe pas."
            });
        }

        //Insérer l'étudiant
        const sql = `
            INSERT INTO etudiants
            (nom, prenom, email, niveau, mot_de_passe, id_filiere)
            VALUES (?, ?, ?, ?, ?, ?)
        `;

        const [result] = await db.query(sql, [
            nom,
            prenom,
            email,
            niveau,
            mot_de_passe,
            id_filiere
        ]);

        //Répondre au frontend
        res.status(201).json({
            message: "Inscription réussie !",
            id_etudiant: result.insertId
        });

    }
    catch (error) {
        console.error(error);
    }

})



app.listen(5000, () => {
    console.log(`Serveur lancé sur http://localhost:5000`);
});
