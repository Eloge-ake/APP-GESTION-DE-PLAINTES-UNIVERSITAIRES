-- Migration à exécuter une seule fois sur une base créée avec l'ancien schema.sql.
-- Les plaintes existantes héritent de la filière actuelle de leur auteur.
USE gestion_plaintes;

ALTER TABLE plaintes ADD COLUMN id_filiere INT NULL AFTER id_etudiant;
UPDATE plaintes p
JOIN etudiants e ON e.id_etudiant = p.id_etudiant
SET p.id_filiere = e.id_filiere
WHERE p.id_filiere IS NULL;
ALTER TABLE plaintes MODIFY id_filiere INT NOT NULL;
ALTER TABLE plaintes
    ADD INDEX idx_plaintes_filiere_date (id_filiere, date_depot),
    ADD CONSTRAINT fk_plainte_filiere FOREIGN KEY (id_filiere)
        REFERENCES filieres(id_filiere) ON DELETE RESTRICT ON UPDATE CASCADE;
