
/* INFORMATIONS DE L'UTILISATEUR */

// Exemple : normalement ces informations viendront du backend
const utilisateur = {
    nom: "Dupont",
    prenom: "Jean",
    email: "jean@email.com",
    filiere: "Informatique",
    annee: "Licence 2",
    role: "Étudiant"
};


// Afficher les informations dans la sidebar et le profil
document.getElementById("sidebar-nom").textContent =
    utilisateur.prenom + " " + utilisateur.nom;

document.getElementById("sidebar-role").textContent =
    utilisateur.role;

document.getElementById("prenom-bienvenue").textContent =
    utilisateur.prenom;

document.getElementById("profil-nom").textContent = utilisateur.nom;
document.getElementById("profil-prenom").textContent = utilisateur.prenom;
document.getElementById("profil-email").textContent = utilisateur.email;
document.getElementById("profil-filiere").textContent = utilisateur.filiere;
document.getElementById("profil-annee").textContent = utilisateur.annee;


// Récupérer les anciennes plaintes
// let plaintes = JSON.parse(localStorage.getItem("plaintes")) || [];



let plaintes = JSON.parse(localStorage.getItem("plaintes")) || [];

// Plaintes d'exemple pour tester l'historique
if (plaintes.length === 0) {

    plaintes = [
        {
            id: 1,
            description: "Je rencontre des difficultés pour accéder au réseau Wi-Fi de l'université depuis plusieurs jours.",
            date: "09/12/2026",
            statut: "En cours"
        },
        {
            id: 2,
            description: "Les ordinateurs de la salle informatique ne fonctionnent pas correctement.",
            date: "08/12/2026",
            statut: "Résolu"
        },
        {
            id: 3,
            description: "Les ventilateurs de notre salle de cours sont en panne.",
            date: "07/12/2026",
            statut: "En cours"
        },
        {
            id: 4,
            description: "Le vidéoprojecteur de la salle 204 ne fonctionne plus.",
            date: "05/12/2026",
            statut: "Résolu"
        },
        {
            id: 5,
            description: "Je n'arrive pas à accéder à mon espace étudiant.",
            date: "03/12/2026",
            statut: "En cours"
        }
    ];

    localStorage.setItem("plaintes", JSON.stringify(plaintes));
}






// CHANGER DE PAGE
function afficherPage(page, bouton) {

    // Cacher toutes les pages
    document.querySelectorAll(".page").forEach(function(element) {
        element.classList.remove("active-page");
    });

    // Retirer la classe active des menus
    document.querySelectorAll(".nav-link").forEach(function(element) {
        element.classList.remove("active");
    });

    // Afficher la page demandée
    document.getElementById("page-" + page).classList.add("active-page");

    // Activer le menu sélectionné
    if (bouton) {
        bouton.classList.add("active");
    }

    // Actualiser l'historique
    if (page === "historique") {
        afficherHistorique();
    }
}


// AFFICHER LE PROFIL
function afficherProfil() {

    document.querySelectorAll(".page").forEach(function(element) {
        element.classList.remove("active-page");
    });

    document.querySelectorAll(".nav-link").forEach(function(element) {
        element.classList.remove("active");
    });

    document.getElementById("page-profil").classList.add("active-page");
}


// ENVOYER UNE PLAINTE
document.getElementById("form-plainte").addEventListener("submit", function(e) {

    e.preventDefault();

    let description = document.getElementById("description").value.trim();

    if (description === "") {
        alert("Veuillez écrire votre plainte.");
        return;
    }

    // Créer une nouvelle plainte
    let nouvellePlainte = {
        id: Date.now(),
        description: description,
        date: new Date().toLocaleDateString("fr-FR"),
        statut: "En cours"
    };

    // Ajouter dans le tableau
    plaintes.push(nouvellePlainte);

    // Sauvegarder dans le navigateur
    localStorage.setItem("plaintes", JSON.stringify(plaintes));

    alert("Votre plainte a été envoyée !");

    // Vider le formulaire
    document.getElementById("description").value = "";

});


// AFFICHER L'HISTORIQUE
function afficherHistorique() {

    let liste = document.getElementById("liste-plaintes");

    // Vider le contenu précédent
    liste.innerHTML = "";

    // Vérifier s'il existe des plaintes
    if (plaintes.length === 0) {

        liste.innerHTML = `
            <div class="empty-message">
                Vous n'avez pas encore envoyé de plainte.
            </div>
        `;

        return;
    }

    // Parcourir les plaintes
    plaintes.slice().reverse().forEach(function(plainte) {

        // Créer une carte
        let carte = document.createElement("div");
        carte.classList.add("plainte-card");

        // Créer la description
        let contenu = document.createElement("div");

        let description = document.createElement("p");
        description.classList.add("plainte-description");
        description.textContent = plainte.description;

        let date = document.createElement("p");
        date.classList.add("plainte-date");
        date.textContent = "Envoyée le " + plainte.date;

        contenu.appendChild(description);
        contenu.appendChild(date);

        // Créer le statut
        let statut = document.createElement("span");
        statut.classList.add("statut");

        statut.textContent = plainte.statut;

        if (plainte.statut === "Résolu") {
            statut.classList.add("resolu");
        } else {
            statut.classList.add("en-cours");
        }

        // Ajouter les éléments dans la carte
        carte.appendChild(contenu);
        carte.appendChild(statut);

        liste.appendChild(carte);

    });
}


// DECONNEXION
function deconnexion() {

    let confirmation = confirm("Voulez-vous vraiment vous déconnecter ?");

    if (confirmation) {
        alert("Vous êtes déconnecté.");

        // À remplacer par la redirection vers la page de connexion
        // window.location.href = "/index.html";
    }

}
