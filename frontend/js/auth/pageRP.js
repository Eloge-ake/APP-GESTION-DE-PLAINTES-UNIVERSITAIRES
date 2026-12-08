async function verifierAcces() {

    const token = localStorage.getItem("token_responsable");

    console.log("Token récupéré :", token);

    if (!token) {
        window.location.href = "/frontend/pages/auth/connexionAdmin.html";
        return;
    }

    try {
        const reponse = await axios.get(
            "http://localhost:5000/responsable/page",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        console.log("Responsable connecté :", reponse.data.responsable);

    } catch (error) {

        console.log("Erreur :", error.response?.data || error.message);

        if (error.response?.status === 401) {
            localStorage.removeItem("token");
            window.location.href = "/frontend/pages/auth/connexionAdmin.html";
        }

    }
}

verifierAcces();