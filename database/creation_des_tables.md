// Création de la base de données 

CREATE DATABASE gestion_plaintes;
USE gestion_plaintes;


// Création de la table des responsable pédagogique

CREATE TABLE responsables_pedagogiques (
    id_responsable INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    prenom VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    mot_de_passe VARCHAR(255) NOT NULL
);


//  Création de la table des domaines pédagogiques

CREATE TABLE domaines_pedagogiques (
    id_domaine INT AUTO_INCREMENT PRIMARY KEY,
    nom_domaine VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,

    id_responsable INT NOT NULL UNIQUE,

    FOREIGN KEY (id_responsable)
    REFERENCES responsables_pedagogiques(id_responsable)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
);


// Création de la table des filières

CREATE TABLE filieres (
    id_filiere INT AUTO_INCREMENT PRIMARY KEY,
    nom_filiere VARCHAR(100) NOT NULL,
    code_filiere VARCHAR(20) NOT NULL UNIQUE,

    id_domaine INT NOT NULL,

    FOREIGN KEY (id_domaine)
    REFERENCES domaines_pedagogiques(id_domaine)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
);


// Création de la table des étudiants

CREATE TABLE etudiants (
    id_etudiant INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    prenom VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    mot_de_passe VARCHAR(255) NOT NULL,
    niveau VARCHAR(20) NOT NULL,

    id_filiere INT NOT NULL,

    FOREIGN KEY (id_filiere)
    REFERENCES filieres(id_filiere)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
);


// Ajouter un domaine pédagique

INSERT INTO responsables_pedagogiques
(nom, prenom, email, mot_de_passe)
VALUES
('ADJRA', 'Eloge', 'eloge@gmail.com', 'hash_mot_de_passe');

SELECT id_responsable
FROM responsables_pedagogiques
WHERE email = 'eloge@gmail.com';

INSERT INTO domaines_pedagogiques
(nom_domaine, description, id_responsable)
VALUES
('Informatique', 'Domaine des technologies',
 1);


// Ajouter des filieres

INSERT INTO filieres
(nom_filiere, code_filiere, id_domaine)
VALUES
('Développement d applications', 'DA', 1),
('Réseaux et Télécommunications', 'RT', 1),
('Systèmes Informatiques', 'SI', 1);


// Ajouter étudiants

INSERT INTO etudiants
(nom, prenom, email, mot_de_passe, niveau, id_filiere)
VALUES
('ADJRA', 'Eloge', 'eloge@gmail.com', 'hash1', 'DA2', 1),

('KOFFI', 'Jean', 'jean@gmail.com', 'hash2', 'DA1', 1),

('MENSAH', 'Ama', 'ama@gmail.com', 'hash3', 'DA2', 2);