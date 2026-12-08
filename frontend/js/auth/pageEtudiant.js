async function verifierAcces() {

    const token = localStorage.getItem("token_etudiant");

    console.log("Token récupéré :", token);

    if (!token) {
        window.location.href = "/frontend/pages/auth/connexionEtudiant.html";
        return;
    }

    try {
        const reponse = await axios.get(
            "http://localhost:5000/etudiant/page",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        console.log("Étudiant connecté :", reponse.data.utilisateur);

    } catch (error) {

        console.log("Erreur :", error.response?.data || error.message);

        if (error.response?.status === 401) {
            localStorage.removeItem("token");
            window.location.href = "/frontend/pages/auth/connexionEtudiant.html";
        }

    }
}

verifierAcces();