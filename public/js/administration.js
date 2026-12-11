
/* =================================
   1. INFORMATIONS DU RESPONSABLE
================================= */

const utilisateur = {
    nom: "Dupont",
    prenom: "Jean",
    email: "jean.dupont@email.com",
    filiere: "Informatique",
    annee: "Licence 2",
    role: "Responsable pédagogique"
};


// Afficher les informations du profil

document.getElementById("sidebar-nom").textContent =
    utilisateur.prenom + " " + utilisateur.nom;

document.getElementById("profil-nom").textContent =
    utilisateur.nom;

document.getElementById("profil-prenom").textContent =
    utilisateur.prenom;

document.getElementById("profil-email").textContent =
    utilisateur.email;

document.getElementById("profil-filiere").textContent =
    utilisateur.filiere;

document.getElementById("profil-annee").textContent =
    utilisateur.annee;

document.getElementById("profil-nom-complet").textContent =
    utilisateur.prenom + " " + utilisateur.nom;

let initiales = utilisateur.prenom[0] + utilisateur.nom[0];

document.getElementById("profil-initiales").textContent = initiales;
document.querySelector(".user-avatar").textContent = initiales;


/* =================================
   2. GESTION DES PLAINTES
================================= */

// Récupérer les plaintes enregistrées

let plaintes = JSON.parse(localStorage.getItem("plaintes")) || [];


// Ajouter des exemples si aucune plainte n'existe

if (plaintes.length === 0) {

    plaintes = [

        {
            id: 1,
            description: "Je rencontre des difficultés pour accéder au réseau Wi-Fi de l'université depuis plusieurs jours.",
            auteur: "Jean Dupont",
            date: "09/12/2026",
            statut: "En cours"
        },

        {
            id: 2,
            description: "Les ordinateurs de la salle informatique ne fonctionnent pas correctement.",
            auteur: "Aya Mensah",
            date: "08/12/2026",
            statut: "En cours"
        },

        {
            id: 3,
            description: "Les ventilateurs de notre salle de cours sont en panne.",
            auteur: "Paul Koffi",
            date: "07/12/2026",
            statut: "En cours"
        },

        {
            id: 4,
            description: "Le vidéoprojecteur de la salle 204 ne fonctionne plus.",
            auteur: "Sarah Johnson",
            date: "06/12/2026",
            statut: "Résolu"
        },

        {
            id: 5,
            description: "Je n'arrive pas à accéder à mon espace étudiant.",
            auteur: "David Agbo",
            date: "05/12/2026",
            statut: "Résolu"
        }

    ];

    sauvegarderPlaintes();
}


// Sauvegarder les plaintes

function sauvegarderPlaintes() {

    localStorage.setItem("plaintes", JSON.stringify(plaintes));

}


/* =================================
   3. NAVIGATION ENTRE LES PAGES
================================= */

function afficherPage(page, bouton) {

    // Cacher toutes les pages

    document.querySelectorAll(".page").forEach(function(element) {

        element.classList.remove("active-page");

    });


    // Enlever active sur les menus

    document.querySelectorAll(".nav-link").forEach(function(element) {

        element.classList.remove("active");

    });


    // Afficher la page demandée

    document.getElementById("page-" + page).classList.add("active-page");


    // Activer le bouton sélectionné

    if (bouton) {

        bouton.classList.add("active");

    }


    // Modifier le fil d'Ariane

    let nomsPages = {
        attente: "Plaintes en attente",
        resolues: "Plaintes résolues",
        profil: "Mon profil"
    };

    document.getElementById("breadcrumb-page").textContent =
        nomsPages[page];


    // Actualiser les données

    if (page === "attente") {

        afficherPlaintesAttente();

    }

    if (page === "resolues") {

        afficherPlaintesResolues();

    }

}


/* =================================
   4. COMPTER LES PLAINTES
================================= */

function actualiserStatistiques() {

    let attente = plaintes.filter(function(plainte) {

        return plainte.statut !== "Résolu";

    });

    let resolues = plaintes.filter(function(plainte) {

        return plainte.statut === "Résolu";

    });


    document.getElementById("count-attente").textContent =
        attente.length;

    document.getElementById("count-resolues").textContent =
        resolues.length;


    document.getElementById("total-attente").textContent =
        attente.length;

    document.getElementById("total-resolues").textContent =
        resolues.length;

    document.getElementById("total-plaintes").textContent =
        plaintes.length;


    document.getElementById("total-resolues-page").textContent =
        resolues.length;

    document.getElementById("total-plaintes-page").textContent =
        plaintes.length;

}


/* =================================
   5. AFFICHER LES PLAINTES EN ATTENTE
================================= */

function afficherPlaintesAttente() {

    let liste = document.getElementById("liste-attente");

    let details = document.getElementById("details-plainte");

    // Vider la liste

    liste.innerHTML = "";

    details.innerHTML = "";


    // Récupérer les plaintes non résolues

    let plaintesAttente = plaintes.filter(function(plainte) {

        return plainte.statut !== "Résolu";

    });


    document.getElementById("resultat-attente").textContent =
        plaintesAttente.length + " plainte(s)";


    // Vérifier si la liste est vide

    if (plaintesAttente.length === 0) {

        liste.innerHTML = `
            <div class="empty-message">
                <div class="empty-icon">✓</div>
                <h3>Aucune plainte en attente</h3>
                <p>Toutes les plaintes ont été traitées.</p>
            </div>
        `;

        actualiserStatistiques();

        return;

    }


    // Parcourir les plaintes

    plaintesAttente.slice().reverse().forEach(function(plainte) {

        // Créer la carte

        let carte = document.createElement("div");

        carte.classList.add("plainte-card");


        // Contenu de la carte

        let contenu = document.createElement("div");

        contenu.classList.add("plainte-content");


        let titre = document.createElement("h3");

        titre.textContent = plainte.description.length > 65
            ? plainte.description.substring(0, 65) + "..."
            : plainte.description;


        let description = document.createElement("p");

        description.textContent = plainte.description;


        let infos = document.createElement("div");

        infos.classList.add("plainte-meta");


        let auteur = document.createElement("small");

        auteur.classList.add("plainte-auteur");

        auteur.textContent = plainte.auteur || "Étudiant";


        let date = document.createElement("small");

        date.textContent = "Envoyée le " + plainte.date;


        infos.appendChild(auteur);
        infos.appendChild(date);


        contenu.appendChild(titre);
        contenu.appendChild(description);
        contenu.appendChild(infos);


        // Statut

        let statut = document.createElement("span");

        statut.classList.add("statut", "en-cours");

        statut.textContent = plainte.statut;


        // Flèche

        let fleche = document.createElement("span");

        fleche.classList.add("card-arrow");

        fleche.textContent = "›";


        // Assembler la carte

        carte.appendChild(contenu);
        carte.appendChild(statut);
        carte.appendChild(fleche);


        // Ouvrir les détails au clic

        carte.addEventListener("click", function() {

            ouvrirPlainte(plainte.id);

        });


        liste.appendChild(carte);

    });


    actualiserStatistiques();

}


/* =================================
   6. OUVRIR LES DETAILS D'UNE PLAINTE
================================= */

function ouvrirPlainte(id) {

    let plainte = plaintes.find(function(element) {

        return element.id === id;

    });


    if (!plainte) return;


    let details = document.getElementById("details-plainte");

    details.innerHTML = "";


    // Créer le conteneur

    let bloc = document.createElement("div");

    bloc.classList.add("detail-plainte");


    // En-tête

    let entete = document.createElement("div");

    entete.classList.add("detail-header");


    let titre = document.createElement("h2");

    titre.textContent = "Détails de la plainte";


    let fermer = document.createElement("button");

    fermer.classList.add("close-detail");

    fermer.textContent = "×";

    fermer.onclick = function() {

        details.innerHTML = "";

    };


    entete.appendChild(titre);
    entete.appendChild(fermer);


    // Informations

    let informations = document.createElement("div");

    informations.classList.add("detail-info");


    let auteur = document.createElement("p");

    auteur.innerHTML = "<strong>Envoyée par :</strong> ";

    auteur.appendChild(document.createTextNode(plainte.auteur || "Étudiant"));


    let date = document.createElement("p");

    date.innerHTML = "<strong>Date :</strong> ";

    date.appendChild(document.createTextNode(plainte.date));


    informations.appendChild(auteur);
    informations.appendChild(date);


    // Description

    let description = document.createElement("div");

    description.classList.add("detail-description");


    let titreDescription = document.createElement("h3");

    titreDescription.textContent = "Description de la plainte";


    let texteDescription = document.createElement("p");

    texteDescription.textContent = plainte.description;


    description.appendChild(titreDescription);
    description.appendChild(texteDescription);


    // Formulaire du statut

    let formulaire = document.createElement("div");

    formulaire.classList.add("status-form");


    let label = document.createElement("label");

    label.textContent = "Modifier le statut de la plainte";


    let select = document.createElement("select");

    select.id = "nouveau-statut";


    let optionEnCours = document.createElement("option");

    optionEnCours.value = "En cours";

    optionEnCours.textContent = "En cours";


    let optionResolu = document.createElement("option");

    optionResolu.value = "Résolu";

    optionResolu.textContent = "Résolu";


    select.appendChild(optionEnCours);
    select.appendChild(optionResolu);


    // Sélectionner le statut actuel

    select.value = plainte.statut;


    // Boutons

    let actions = document.createElement("div");

    actions.classList.add("detail-actions");


    let valider = document.createElement("button");

    valider.classList.add("btn-valider");

    valider.textContent = "Valider";

    valider.onclick = function() {

        validerStatut(id);

    };


    let annuler = document.createElement("button");

    annuler.classList.add("btn-annuler");

    annuler.textContent = "Annuler";

    annuler.onclick = function() {

        details.innerHTML = "";

    };


    actions.appendChild(valider);
    actions.appendChild(annuler);


    formulaire.appendChild(label);
    formulaire.appendChild(select);
    formulaire.appendChild(actions);


    // Assembler tous les éléments

    bloc.appendChild(entete);
    bloc.appendChild(informations);
    bloc.appendChild(description);
    bloc.appendChild(formulaire);

    details.appendChild(bloc);


    // Descendre automatiquement vers les détails

    details.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });

}


/* =================================
   7. VALIDER LE CHANGEMENT DE STATUT
================================= */

function validerStatut(id) {

    // Retrouver la plainte

    let plainte = plaintes.find(function(element) {

        return element.id === id;

    });


    if (!plainte) return;


    // Récupérer le nouveau statut

    let nouveauStatut = document.getElementById("nouveau-statut").value;


    // Vérifier si le statut a changé

    if (plainte.statut === nouveauStatut) {

        alert("Aucune modification effectuée.");

        return;

    }


    // Modifier le statut

    plainte.statut = nouveauStatut;


    // Enregistrer dans localStorage

    sauvegarderPlaintes();


    alert("Le statut de la plainte a été modifié !");


    // Actualiser les données

    actualiserStatistiques();


    // Fermer les détails

    document.getElementById("details-plainte").innerHTML = "";


    // Actualiser la liste

    afficherPlaintesAttente();

}


/* =================================
   8. AFFICHER LES PLAINTES RESOLUES
================================= */

function afficherPlaintesResolues() {

    let liste = document.getElementById("liste-resolues");

    liste.innerHTML = "";


    // Récupérer les plaintes résolues

    let plaintesResolues = plaintes.filter(function(plainte) {

        return plainte.statut === "Résolu";

    });


    document.getElementById("resultat-resolues").textContent =
        plaintesResolues.length + " plainte(s)";


    // Vérifier si la liste est vide

    if (plaintesResolues.length === 0) {

        liste.innerHTML = `
            <div class="empty-message">
                <div class="empty-icon">▤</div>
                <h3>Aucune plainte résolue</h3>
                <p>Les plaintes traitées apparaîtront ici.</p>
            </div>
        `;

        actualiserStatistiques();

        return;

    }


    // Parcourir les plaintes

    plaintesResolues.slice().reverse().forEach(function(plainte) {

        let carte = document.createElement("div");

        carte.classList.add("plainte-card");


        let contenu = document.createElement("div");

        contenu.classList.add("plainte-content");


        let titre = document.createElement("h3");

        titre.textContent = plainte.description.length > 65
            ? plainte.description.substring(0, 65) + "..."
            : plainte.description;


        let description = document.createElement("p");

        description.textContent = plainte.description;


        let infos = document.createElement("div");

        infos.classList.add("plainte-meta");


        let auteur = document.createElement("small");

        auteur.classList.add("plainte-auteur");

        auteur.textContent = plainte.auteur || "Étudiant";


        let date = document.createElement("small");

        date.textContent = "Envoyée le " + plainte.date;


        infos.appendChild(auteur);
        infos.appendChild(date);


        contenu.appendChild(titre);
        contenu.appendChild(description);
        contenu.appendChild(infos);


        let statut = document.createElement("span");

        statut.classList.add("statut", "resolu");

        statut.textContent = "Résolu";


        carte.appendChild(contenu);
        carte.appendChild(statut);


        liste.appendChild(carte);

    });


    actualiserStatistiques();

}


/* =================================
   9. AFFICHER LE PROFIL
================================= */

function afficherProfil() {

    // Cacher toutes les pages

    document.querySelectorAll(".page").forEach(function(element) {

        element.classList.remove("active-page");

    });


    // Désactiver les menus

    document.querySelectorAll(".nav-link").forEach(function(element) {

        element.classList.remove("active");

    });


    // Afficher le profil

    document.getElementById("page-profil").classList.add("active-page");


    // Modifier le fil d'Ariane

    document.getElementById("breadcrumb-page").textContent = "Mon profil";

}


/* =================================
   10. DECONNEXION
================================= */

function deconnexion() {

    let confirmation = confirm(
        "Voulez-vous vraiment vous déconnecter ?"
    );


    if (confirmation) {

        // Dans un vrai projet, on détruira ici la session.
        window.location.href = "/connexion-responsable.html";

    }

}


/* =================================
   11. INITIALISATION
================================= */

// Afficher les données dès le chargement

actualiserStatistiques();

afficherPlaintesAttente();
