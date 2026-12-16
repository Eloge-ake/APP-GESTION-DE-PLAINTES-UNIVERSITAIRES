-- Initialisation non destructive : ne supprime jamais une base existante.
CREATE DATABASE IF NOT EXISTS gestion_plaintes CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE gestion_plaintes;

CREATE TABLE IF NOT EXISTS domaines_pedagogiques (
    id_domaine INT AUTO_INCREMENT PRIMARY KEY,
    nom_domaine VARCHAR(100) NOT NULL UNIQUE,
    description TEXT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS filieres (
    id_filiere INT AUTO_INCREMENT PRIMARY KEY,
    nom_filiere VARCHAR(100) NOT NULL,
    code_filiere VARCHAR(20) NOT NULL UNIQUE,
    id_domaine INT NOT NULL,
    CONSTRAINT fk_filiere_domaine FOREIGN KEY (id_domaine) REFERENCES domaines_pedagogiques(id_domaine)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS responsables_pedagogiques (
    id_responsable INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    prenom VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    mot_de_passe VARCHAR(255) NOT NULL,
    role ENUM('administrateur','responsable_filiere') NOT NULL,
    id_filiere INT NULL UNIQUE,
    INDEX idx_responsable_role (role),
    CONSTRAINT fk_responsable_filiere FOREIGN KEY (id_filiere) REFERENCES filieres(id_filiere)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS etudiants (
    id_etudiant INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    prenom VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    mot_de_passe VARCHAR(255) NOT NULL,
    niveau VARCHAR(20) NOT NULL,
    id_filiere INT NOT NULL,
    CONSTRAINT fk_etudiant_filiere FOREIGN KEY (id_filiere) REFERENCES filieres(id_filiere)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS plaintes (
    id_plainte INT AUTO_INCREMENT PRIMARY KEY,
    titre VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    date_depot DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    statut ENUM('en_attente','en_cours','traitee','rejetee') NOT NULL DEFAULT 'en_attente',
    reponse TEXT NULL,
    est_supprimee BOOLEAN NOT NULL DEFAULT FALSE,
    id_etudiant INT NOT NULL,
    id_filiere INT NOT NULL,
    INDEX idx_plaintes_statut (statut),
    INDEX idx_plaintes_etudiant (id_etudiant),
    INDEX idx_plaintes_filiere_date (id_filiere, date_depot),
    CONSTRAINT fk_plainte_etudiant FOREIGN KEY (id_etudiant) REFERENCES etudiants(id_etudiant)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_plainte_filiere FOREIGN KEY (id_filiere) REFERENCES filieres(id_filiere)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

INSERT INTO domaines_pedagogiques (nom_domaine, description) VALUES
    ('Informatique', 'Technologies numériques et systèmes'),
    ('Gestion', 'Économie, comptabilité et management'),
    ('Ingénierie et industrie', 'Génie civil et génie industriel')
ON DUPLICATE KEY UPDATE nom_domaine = VALUES(nom_domaine);

INSERT INTO filieres (nom_filiere, code_filiere, id_domaine)
SELECT 'Développement d’applications', 'DA', id_domaine FROM domaines_pedagogiques WHERE nom_domaine='Informatique'
ON DUPLICATE KEY UPDATE nom_filiere = VALUES(nom_filiere), id_domaine = VALUES(id_domaine);
INSERT INTO filieres (nom_filiere, code_filiere, id_domaine)
SELECT 'Réseaux et Télécommunications', 'RT', id_domaine FROM domaines_pedagogiques WHERE nom_domaine='Informatique'
ON DUPLICATE KEY UPDATE nom_filiere = VALUES(nom_filiere), id_domaine = VALUES(id_domaine);
INSERT INTO filieres (nom_filiere, code_filiere, id_domaine)
SELECT 'Systèmes Informatiques', 'SI', id_domaine FROM domaines_pedagogiques WHERE nom_domaine='Informatique'
ON DUPLICATE KEY UPDATE nom_filiere = VALUES(nom_filiere), id_domaine = VALUES(id_domaine);
INSERT INTO filieres (nom_filiere, code_filiere, id_domaine)
SELECT 'Gestion des Entreprises', 'GE', id_domaine FROM domaines_pedagogiques WHERE nom_domaine='Gestion'
ON DUPLICATE KEY UPDATE nom_filiere = VALUES(nom_filiere), id_domaine = VALUES(id_domaine);
INSERT INTO filieres (nom_filiere, code_filiere, id_domaine)
SELECT 'Génie civil', 'GC', id_domaine FROM domaines_pedagogiques WHERE nom_domaine='Ingénierie et industrie'
ON DUPLICATE KEY UPDATE nom_filiere = VALUES(nom_filiere), id_domaine = VALUES(id_domaine);
INSERT INTO filieres (nom_filiere, code_filiere, id_domaine)
SELECT 'Génie industriel', 'GI', id_domaine FROM domaines_pedagogiques WHERE nom_domaine='Ingénierie et industrie'
ON DUPLICATE KEY UPDATE nom_filiere = VALUES(nom_filiere), id_domaine = VALUES(id_domaine);
