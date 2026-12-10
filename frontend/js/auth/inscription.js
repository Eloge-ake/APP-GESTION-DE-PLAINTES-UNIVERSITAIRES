
const inscriptionForm = document.querySelector(".inscriptionForm");

const nameInput = document.querySelector(".nameInput");
const firstnameInput = document.querySelector(".firstnameInput");
const emailInput = document.querySelector(".emailInput");
const selectFiliere = document.querySelector(".filiereInput");
const niveauInput = document.querySelector(".niveauInput");
const passwordInput = document.querySelector(".passwordInput");


// 1. Récupérer les filières
async function chargerFilieres() {

    try {

        const response = await axios.get(
            "http://localhost:5000/filieres"
        );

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

    } catch (error) {

        console.error(error);

        alert("Impossible de charger les filières.");

    }

}

chargerFilieres();


// 2. Inscription
inscriptionForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const etudiant = {

        nom: nameInput.value.trim(),

        prenom: firstnameInput.value.trim(),

        email: emailInput.value.trim(),

        id_filiere: Number(selectFiliere.value),

        niveau: niveauInput.value.trim(),

        mot_de_passe: passwordInput.value

    };

    try {

        const response = await axios.post(
            "http://localhost:5000/inscription/etudiant",
            etudiant
        );

        // 3. Récupérer le token
        const token = response.data.token;

        // 4. Enregistrer le token
        localStorage.setItem("token", token);

        // 5. Enregistrer les informations utilisateur
        localStorage.setItem(
            "utilisateur",
            JSON.stringify(response.data.utilisateur)
        );

        // 6. Réinitialiser le formulaire
        inscriptionForm.reset();

        alert(response.data.message);

        // 7. Rediriger vers l'espace étudiant
        window.location.href = "/frontend/pages/auth/pageEtudiant.html";

    } catch (error) {

        console.error(
            "Erreur :",
            error.response?.data || error.message
        );

        alert(
            error.response?.data?.message ||
            "Une erreur est survenue lors de l'inscription."
        );

    }

});
