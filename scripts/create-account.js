require('dotenv').config();

const readline = require('node:readline/promises');
const { stdin, stdout } = require('node:process');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

const roleArgument = process.argv.indexOf('--role');
const role = roleArgument >= 0 ? process.argv[roleArgument + 1] : '';
const validRoles = ['administrateur', 'responsable_filiere'];

function askHidden(question) {
    if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
        const prompt = readline.createInterface({ input: stdin, output: stdout });
        return prompt.question(`${question} (saisie visible dans ce terminal) `).finally(() => prompt.close());
    }

    return new Promise((resolve, reject) => {
        let value = '';
        stdout.write(question);
        stdin.setRawMode(true);
        stdin.resume();

        const finish = (error = null) => {
            stdin.removeListener('data', onData);
            stdin.setRawMode(false);
            stdout.write('\n');
            if (error) reject(error);
            else resolve(value);
        };

        const onData = chunk => {
            for (const character of chunk.toString('utf8')) {
                if (character === '\u0003') return finish(new Error('Saisie annulée.'));
                if (character === '\r' || character === '\n') return finish();
                if (character === '\u007f' || character === '\b') {
                    if (value.length) {
                        value = Array.from(value).slice(0, -1).join('');
                        stdout.write('\b \b');
                    }
                    continue;
                }
                if (character >= ' ') {
                    value += character;
                    stdout.write('*');
                }
            }
        };

        stdin.on('data', onData);
    });
}

async function ask(question) {
    const prompt = readline.createInterface({ input: stdin, output: stdout });
    try {
        return (await prompt.question(question)).trim();
    } finally {
        prompt.close();
    }
}

async function main() {
    if (!validRoles.includes(role)) {
        throw new Error('Usage : npm run account:create -- --role administrateur|responsable_filiere');
    }

    const nom = await ask('Nom : ');
    const prenom = await ask('Prénom : ');
    const email = (await ask('Adresse e-mail : ')).toLowerCase();
    if (!nom || !prenom || !/^\S+@\S+\.\S+$/.test(email)) {
        throw new Error('Nom, prénom et adresse e-mail valide sont obligatoires.');
    }

    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || '127.0.0.1',
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'gestion_plaintes',
        charset: 'utf8mb4'
    });

    try {
        const [[students], [staff]] = await Promise.all([
            connection.execute('SELECT id_etudiant FROM etudiants WHERE email = ?', [email]),
            connection.execute('SELECT id_responsable FROM responsables_pedagogiques WHERE email = ?', [email])
        ]);
        if (students.length || staff.length) {
            throw new Error('Cette adresse e-mail est déjà utilisée par un compte.');
        }

        let idFiliere = null;
        if (role === 'responsable_filiere') {
            const [filieres] = await connection.execute('SELECT id_filiere, code_filiere, nom_filiere FROM filieres ORDER BY nom_filiere');
            if (!filieres.length) throw new Error('Aucune filière n’existe. Initialisez d’abord la base.');
            stdout.write('\nFilières disponibles :\n');
            for (const filiere of filieres) stdout.write(`  ${filiere.code_filiere} — ${filiere.nom_filiere}\n`);

            const code = (await ask('\nCode de la filière à attribuer : ')).toUpperCase();
            const filiere = filieres.find(item => item.code_filiere.toUpperCase() === code);
            if (!filiere) throw new Error('Code de filière inconnu.');
            const [assigned] = await connection.execute(
                "SELECT id_responsable FROM responsables_pedagogiques WHERE role='responsable_filiere' AND id_filiere = ?",
                [filiere.id_filiere]
            );
            if (assigned.length) throw new Error('Cette filière a déjà un responsable.');
            idFiliere = filiere.id_filiere;
        }

        const motDePasse = await askHidden('Mot de passe (12 caractères minimum) : ');
        const confirmation = await askHidden('Confirmer le mot de passe : ');
        if (motDePasse.length < 12) throw new Error('Le mot de passe doit contenir au moins 12 caractères.');
        if (motDePasse !== confirmation) throw new Error('Les mots de passe ne correspondent pas.');

        const hash = await bcrypt.hash(motDePasse, 12);
        await connection.execute(`
            INSERT INTO responsables_pedagogiques (nom, prenom, email, mot_de_passe, role, id_filiere)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [nom, prenom, email, hash, role, idFiliere]);

        stdout.write(`Compte ${role === 'administrateur' ? 'administrateur' : 'responsable'} créé pour ${email}.\n`);
    } finally {
        await connection.end();
    }
}

main().catch(error => {
    console.error(`Création du compte impossible : ${error.message}`);
    process.exitCode = 1;
});
