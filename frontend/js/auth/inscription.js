
// Récupération du formulaire
const inscriptionForm = document.querySelector(".inscriptionForm");

// Récupération des champs
const nameInput = document.querySelector(".nameInput");
const firstnameInput = document.querySelector(".firstnameInput");
const emailInput = document.querySelector(".emailInput");
const selectFiliere = document.querySelector(".filiereInput");
const niveauInput = document.querySelector(".niveauInput");
const passwordInput = document.querySelector(".passwordInput");


axios.get("http://localhost:5000/filieres")
.then(response => {
    const filieres = response.data;

    selectFiliere.innerHTML = `
        <option value="">-- Choisir votre filière --</option>
    `;

    filieres.forEach(filiere => {

        const option = document.createElement("option");

        option.value = filiere.id_filiere;
        option.textContent = filiere.nom_filiere;

        selectFiliere.appendChild(option);

    });

})
.catch(error => {

    console.error("Erreur :", error);

    selectFiliere.innerHTML = `
        <option value="">Impossible de charger les filières</option>
    `;

});


// Écoute de la soumission du formulaire
inscriptionForm.addEventListener("submit", async (event) => {

    // Empêcher le rechargement de la page
    event.preventDefault();

    // Récupération des valeurs saisies
    // const nom = nameInput.value.trim();
    // const prenom = firstnameInput.value.trim();
    // const email = emailInput.value.trim();
    // const id_filiere = Number(selectFiliere.value);
    // const niveau = niveauInput.value;
    // const mot_de_passe = passwordInput.value;

    // Création de l'objet etudiant avec les valeurs récupérées
    const etudiant = {
        nom: nameInput.value.trim(),
        prenom: firstnameInput.value.trim(),
        email: emailInput.value.trim(),
        id_filiere: Number(selectFiliere.value),
        niveau: niveauInput.value.trim(),
        mot_de_passe: passwordInput.value
    };

    try{
        const response = await axios.post("http://localhost:5000/inscription/etudiant", etudiant)

        alert(response.data.message);
        // formulaire.reset();
    }
    catch(error){
        console.error("Erreur :", error.response?.data || error.message)

        alert(
            error.response?.data?.message ||
            "Une erreur est survenue lors de l'inscription"
        );
    }

    // Affichage dans la console
    console.log(etudiant);

});
