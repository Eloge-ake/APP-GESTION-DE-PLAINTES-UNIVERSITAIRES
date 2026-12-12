# Gestion des plaintes universitaires

Application Express/MySQL avec trois rôles : étudiant, responsable de filière et administrateur. `server.js` est l’unique serveur actif et les pages client utilisent les routes de ce fichier.

Tous les rôles utilisent la page unique `/index.html`. La route `POST /connexion` identifie le compte par son adresse e-mail et renvoie vers l’espace correspondant. Si une même adresse existe dans les tables étudiant et responsable, la connexion est refusée pour éviter toute ambiguïté.

## Installation

1. Installer Node.js et MySQL 8.
2. Copier `.env.example` en `.env` et renseigner les paramètres MySQL ainsi qu’une valeur aléatoire forte pour `JWT_SECRET`.
3. Exécuter `database/schema.sql` sur une nouvelle installation. Ce script ne supprime pas les bases ni les données existantes.
4. Pour une base créée avec l’ancien schéma, sauvegarder la base puis exécuter une seule fois `database/migration_plainte_filiere.sql`.
5. Exécuter `npm install`, puis `npm start` depuis ce dossier. Le serveur ne démarre pas si MySQL est indisponible.
6. Ouvrir `http://localhost:5000`.

Le schéma ajoute les domaines et filières de démonstration, un compte administrateur et un responsable par filière. Les comptes de démonstration utilisent le mot de passe `MotDePasse123`; remplacez-les avant toute mise en ligne. Les étudiants peuvent créer leur compte depuis la page d’inscription.

## Règles métier

- Une plainte conserve la filière de l’étudiant au moment du dépôt dans `plaintes.id_filiere`. Modifier son profil ne déplace donc pas ses anciennes plaintes.
- Un responsable est lié à une seule filière par `responsables_pedagogiques.id_filiere` (clé étrangère et contrainte unique).
- L’API responsable filtre les plaintes sur cette filière et ne renvoie aucune identité d’étudiant.
- Seule l’API administrateur renvoie nom, prénom, email et identifiant de l’émetteur, avec les plaintes de toutes les filières.
- Les étudiants voient leur profil modifiable, peuvent déposer des plaintes et consulter leur historique avec les réponses et statuts.

## Configuration

`CORS_ORIGIN` accepte une liste séparée par des virgules d’origines autorisées lorsqu’un client distinct est utilisé. Les pages servies par Express utilisent la même origine. Les jetons de démonstration expirent après deux heures.
