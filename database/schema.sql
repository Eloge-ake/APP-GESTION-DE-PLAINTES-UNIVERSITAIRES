-- =====================================================================
-- Base de données : gestion des plaintes des étudiants (MySQL 8)

--Créaction de la bases de donnés =====================================================================


CREATE DATABASE gestion_plaintes
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE gestion_plaintes;

-- ---------------------------------------------------------------------
-- 1. RESPONSABLES PÉDAGOGIQUES : comptes de l'administration
--    Les responsables ne s'inscrivent pas : ils sont créés en base.
-- ---------------------------------------------------------------------
CREATE TABLE responsables_pedagogiques (
    id_responsable INT AUTO_INCREMENT PRIMARY KEY,
    nom            VARCHAR(100) NOT NULL,
    prenom         VARCHAR(100) NOT NULL,
    email          VARCHAR(150) NOT NULL UNIQUE,
    mot_de_passe   VARCHAR(255) NOT NULL          -- hash bcrypt, jamais le mot de passe en clair
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. DOMAINES PÉDAGOGIQUES : un domaine a UN seul responsable
-- ---------------------------------------------------------------------
CREATE TABLE domaines_pedagogiques (
    id_domaine     INT AUTO_INCREMENT PRIMARY KEY,
    nom_domaine    VARCHAR(100) NOT NULL UNIQUE,
    description    TEXT,
    id_responsable INT NOT NULL UNIQUE,
    CONSTRAINT fk_domaine_responsable
        FOREIGN KEY (id_responsable) REFERENCES responsables_pedagogiques (id_responsable)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. FILIÈRES : chaque filière appartient à UN domaine
-- ---------------------------------------------------------------------
CREATE TABLE filieres (
    id_filiere   INT AUTO_INCREMENT PRIMARY KEY,
    nom_filiere  VARCHAR(100) NOT NULL,
    code_filiere VARCHAR(20)  NOT NULL UNIQUE,
    id_domaine   INT NOT NULL,
    CONSTRAINT fk_filiere_domaine
        FOREIGN KEY (id_domaine) REFERENCES domaines_pedagogiques (id_domaine)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. ÉTUDIANTS : chaque étudiant appartient à UNE filière
--    niveau : année d'étude seulement (L1, L2, L3...). La filière est déjà dans id_filiere.
-- ---------------------------------------------------------------------
CREATE TABLE etudiants (
    id_etudiant  INT AUTO_INCREMENT PRIMARY KEY,
    nom          VARCHAR(100) NOT NULL,
    prenom       VARCHAR(100) NOT NULL,
    email        VARCHAR(150) NOT NULL UNIQUE,
    mot_de_passe VARCHAR(255) NOT NULL,           -- hash bcrypt
    niveau       VARCHAR(20)  NOT NULL,
    id_filiere   INT NOT NULL,
    CONSTRAINT fk_etudiant_filiere
        FOREIGN KEY (id_filiere) REFERENCES filieres (id_filiere)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 5. PLAINTES (table ajoutée)
--    Saisis par l'étudiant : titre, description.
--    Remplis par le système : date_depot, statut, id_etudiant (lu dans le token).
--    Routage : plainte -> étudiant -> filière -> domaine -> responsable.
--    id_etudiant ne doit JAMAIS être renvoyé à l'interface administration.
-- ---------------------------------------------------------------------
CREATE TABLE plaintes (
    id_plainte    INT AUTO_INCREMENT PRIMARY KEY,
    titre         VARCHAR(150) NOT NULL,
    description   TEXT NOT NULL,
    date_depot    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    statut        ENUM('en_attente','en_cours','traitee','rejetee')
                  NOT NULL DEFAULT 'en_attente',
    reponse       TEXT NULL,                       -- NULL = pas encore de réponse
    est_supprimee BOOLEAN NOT NULL DEFAULT FALSE,  -- suppression logique
    id_etudiant   INT NOT NULL,
    KEY idx_plaintes_statut (statut),
    CONSTRAINT fk_plainte_etudiant
        FOREIGN KEY (id_etudiant) REFERENCES etudiants (id_etudiant)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- DONNÉES DE TEST
-- Tous les comptes ont le mot de passe : MotDePasse123
-- (la valeur stockée est son hash bcrypt)
-- ---------------------------------------------------------------------
INSERT INTO responsables_pedagogiques (nom, prenom, email, mot_de_passe) VALUES
('ADJRA', 'Eloge', 'eloge@gmail.com', '$2b$10$LeflP3.io6H7LXDIMl4UN.BUGZ03YbADcvdQ2adYDRwWcXtFN6TQW');

INSERT INTO domaines_pedagogiques (nom_domaine, description, id_responsable) VALUES
('Informatique', 'Domaine des technologies', 1);

INSERT INTO filieres (nom_filiere, code_filiere, id_domaine) VALUES
('Développement d''applications', 'DA', 1),
('Réseaux et Télécommunications', 'RT', 1),
('Systèmes Informatiques', 'SI', 1);

INSERT INTO etudiants (nom, prenom, email, mot_de_passe, niveau, id_filiere) VALUES
('ADJRA',  'Eloge', 'eloge@gmail.com', '$2b$10$LeflP3.io6H7LXDIMl4UN.BUGZ03YbADcvdQ2adYDRwWcXtFN6TQW', 'L2', 1),
('KOFFI',  'Jean',  'jean@gmail.com',  '$2b$10$LeflP3.io6H7LXDIMl4UN.BUGZ03YbADcvdQ2adYDRwWcXtFN6TQW', 'L1', 1),
('MENSAH', 'Ama',   'ama@gmail.com',   '$2b$10$LeflP3.io6H7LXDIMl4UN.BUGZ03YbADcvdQ2adYDRwWcXtFN6TQW', 'L2', 2);
