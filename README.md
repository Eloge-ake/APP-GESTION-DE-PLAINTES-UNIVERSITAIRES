# Gestion des plaintes universitaires

Application Express et MySQL avec trois rôles : étudiant, responsable de filière et administrateur. L’accueil est servi sur `/`, et les rôles professionnels utilisent la page de connexion `/connexion.html`.

## Première installation

Prérequis : Node.js 18 ou plus récent et MySQL 8.

1. Créer le fichier de configuration local :

   ```powershell
   Copy-Item .env.example .env
   ```

   Sur macOS ou Linux, utiliser `cp .env.example .env`. Modifier `.env` et renseigner l’utilisateur et le mot de passe MySQL. Garder `DB_NAME=gestion_plaintes` pour l’initialisation fournie. Remplacer aussi `JWT_SECRET` par une chaîne aléatoire longue.

2. Démarrer le service MySQL, puis installer les dépendances et créer la base et ses tables :

   ```sh
   npm run setup
   ```

   Cette commande lance `npm ci` puis `npm run db:init`. Le compte MySQL configuré doit pouvoir créer la base `gestion_plaintes` et ses tables.

3. Créer un compte administrateur initial :

   ```sh
   npm run account:create:admin
   ```

4. Créer un responsable de filière :

   ```sh
   npm run account:create:responsable
   ```

   Le script demande le nom, le prénom, l’adresse e-mail et, pour un responsable, le code de la filière. Le mot de passe est saisi masqué et doit contenir au moins 12 caractères. Une filière ne peut avoir qu’un seul responsable. Réexécuter la commande pour créer d’autres administrateurs ou des responsables pour les autres filières.

5. Lancer l’application :

   ```sh
   npm start
   ```

6. Ouvrir <http://localhost:5000>.

Le schéma d’une nouvelle installation ne crée aucun compte professionnel avec un mot de passe prédéfini. Chaque mot de passe administrateur ou responsable est choisi lors de l’exécution de la commande de création correspondante ; il n’existe donc pas de mot de passe fixe à publier dans ce README. Choisissez un mot de passe distinct pour chaque compte et conservez-le dans le gestionnaire de mots de passe de l’organisation. Les étudiants peuvent créer leur compte depuis la page d’inscription.

## Commandes disponibles

- `npm run setup` : installe les dépendances verrouillées et initialise une nouvelle base.
- `npm run db:init` : initialise ou complète les tables de la base `gestion_plaintes`.
- `npm run account:create:admin` : crée un administrateur supplémentaire.
- `npm run account:create:responsable` : crée un responsable affecté à une filière libre.
- `npm run account:create -- --role administrateur|responsable_filiere` : commande générique équivalente.
- `npm start` : démarre le serveur après vérification de MySQL et de `JWT_SECRET`.

## Règles métier

- Une plainte conserve la filière de l’étudiant au moment du dépôt dans `plaintes.id_filiere`.
- Un responsable est rattaché à une seule filière et une filière n’a qu’un responsable.
- Les responsables ne voient que les plaintes de leur filière et ne voient pas l’identité des étudiants.
- Seul un administrateur peut supprimer une plainte ; elle est alors masquée dans tous les espaces.
- Seule l’interface administrateur peut consulter les informations d’identité liées aux plaintes.

## Organisation

- `src/server.js` et `src/app.js` : démarrage et configuration Express.
- `src/config/`, `src/middlewares/`, `src/routes/` et `src/utils/` : accès aux données, authentification, routes et fonctions communes.
- `public/` : pages, styles, scripts et images du navigateur.
- `database/` : schéma de départ pour une installation neuve.
- `scripts/` : initialisation de base et création sécurisée des comptes professionnels.

Le fichier `.env` contient des secrets locaux et ne doit pas être partagé. Les pages servies par Express sont sur la même origine ; `CORS_ORIGIN` ne sert que si un client externe est utilisé.
