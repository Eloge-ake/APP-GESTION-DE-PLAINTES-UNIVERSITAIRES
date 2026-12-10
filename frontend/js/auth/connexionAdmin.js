
const connexionForm = document.querySelector(".connexionForm");

const emailInput = document.querySelector(".emailInput");
const passwordInput = document.querySelector(".passwordInput");


connexionForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    // 1. Récupérer les données
    const responsable = {

        email: emailInput.value.trim(),

        password: passwordInput.value

    };

    try {

        // 2. Envoyer les données au backend
        const response = await axios.post(
            "http://localhost:5000/connexion/responsable",
            responsable
        );

        // 3. Récupérer le token
        const token = response.data.token;

        // 4. Enregistrer le token
        localStorage.setItem("token_responsable", token);

        // 5. Enregistrer les informations du responsable
        localStorage.setItem(
            "responsable",
            JSON.stringify(response.data.responsable)
        );

        // 6. Afficher le message
        alert(response.data.message);

        // 7. Réinitialiser le formulaire
        connexionForm.reset();

        // 8. Redirection
        window.location.href =
            "/frontend/pages/auth/pageRP.html";

    } catch (error) {

        console.error(
            error.response?.data || error.message
        );

        alert(
            error.response?.data?.message ||
            "Une erreur est survenue lors de la connexion."
        );

    }

});
