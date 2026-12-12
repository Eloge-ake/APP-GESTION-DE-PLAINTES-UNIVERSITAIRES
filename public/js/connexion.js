const connexionForm = document.getElementById('connexion-form');

connexionForm.addEventListener('submit', async event => {
    event.preventDefault();
    const button = connexionForm.querySelector('button[type="submit"]');
    button.disabled = true;

    try {
        const response = await axios.post('/connexion', {
            email: document.getElementById('email').value.trim(),
            password: document.getElementById('password').value
        });
        const utilisateur = response.data.utilisateur;

        localStorage.removeItem('token_etudiant');
        localStorage.removeItem('token_responsable');
        localStorage.setItem('utilisateur', JSON.stringify(utilisateur));

        if (utilisateur.role === 'etudiant') {
            localStorage.setItem('token_etudiant', response.data.token);
            window.location.replace('/etudiant.html');
        } else if (utilisateur.role === 'responsable_filiere' || utilisateur.role === 'administrateur') {
            localStorage.setItem('token_responsable', response.data.token);
            window.location.replace('/administration.html');
        } else {
            throw new Error('Rôle de compte inconnu.');
        }
    } catch (error) {
        alert(error.response?.data?.message || error.message || 'Erreur lors de la connexion.');
        button.disabled = false;
    }
});
