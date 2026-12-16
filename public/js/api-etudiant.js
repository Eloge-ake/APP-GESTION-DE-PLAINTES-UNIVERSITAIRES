const apiStudent = axios.create({ baseURL: '' });
apiStudent.interceptors.request.use(config => {
    const token = localStorage.getItem('token_etudiant');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

let studentProfile;
const escapeHtml = value => {
    const element = document.createElement('div');
    element.textContent = value == null ? '' : String(value);
    return element.innerHTML;
};

async function chargerProfilEtudiant() {
    const response = await apiStudent.get('/etudiant/page');
    studentProfile = response.data.utilisateur;
    document.getElementById('sidebar-nom').textContent = `${studentProfile.prenom} ${studentProfile.nom}`;
    document.getElementById('prenom-bienvenue').textContent = studentProfile.prenom;
    document.getElementById('profil-nom').textContent = studentProfile.nom;
    document.getElementById('profil-prenom').textContent = studentProfile.prenom;
    document.getElementById('profil-email').textContent = studentProfile.email;
    document.getElementById('profil-filiere').textContent = studentProfile.filiere;
    document.getElementById('profil-annee').textContent = studentProfile.niveau;
    const filieres = await axios.get('/filieres');
    const select = document.getElementById('profil-edit-filiere');
    select.innerHTML = filieres.data.map(filiere => `<option value="${filiere.id_filiere}">${escapeHtml(filiere.nom_filiere)}</option>`).join('');
    select.value = studentProfile.id_filiere;
    document.getElementById('profil-edit-nom').value = studentProfile.nom;
    document.getElementById('profil-edit-prenom').value = studentProfile.prenom;
    document.getElementById('profil-edit-email').value = studentProfile.email;
    document.getElementById('profil-edit-niveau').value = studentProfile.niveau;
    await chargerHistoriqueEtudiant();
}

async function chargerHistoriqueEtudiant() {
    const liste = document.getElementById('liste-plaintes');
    try {
        const response = await apiStudent.get('/api/plaintes/mes');
        if (!response.data.length) {
            liste.innerHTML = '<div class="empty-message">Vous n’avez pas encore envoyé de plainte.</div>';
            return;
        }
        liste.innerHTML = response.data.map(plainte => `
            <article class="plainte-card">
                <div class="plainte-content"><h3>${escapeHtml(plainte.titre)}</h3>
                    <p class="plainte-description">${escapeHtml(plainte.description)}</p>
                    ${plainte.reponse ? `<p><strong>Réponse :</strong> ${escapeHtml(plainte.reponse)}</p>` : ''}
                    <p class="plainte-date">Déposée le ${new Date(plainte.date_depot).toLocaleString('fr-FR')}</p>
                </div><span class="statut ${plainte.statut === 'traitee' ? 'resolu' : 'en-cours'}">${libelleStatut(plainte.statut)}</span>
            </article>`).join('');
    } catch (error) {
        liste.textContent = error.response?.data?.message || 'Impossible de charger votre historique.';
    }
}

function libelleStatut(statut) {
    return { en_attente: 'En attente', en_cours: 'En cours', traitee: 'Traitée', rejetee: 'Rejetée' }[statut] || statut;
}

function afficherPage(page, bouton) {
    document.querySelectorAll('.page').forEach(element => element.classList.remove('active-page'));
    document.querySelectorAll('.nav-link').forEach(element => element.classList.remove('active'));
    document.getElementById(`page-${page}`).classList.add('active-page');
    if (bouton) bouton.classList.add('active');
    if (page === 'historique') chargerHistoriqueEtudiant();
}

function afficherProfil() {
    document.querySelectorAll('.page').forEach(element => element.classList.remove('active-page'));
    document.querySelectorAll('.nav-link').forEach(element => element.classList.remove('active'));
    document.getElementById('page-profil').classList.add('active-page');
    fermerModificationProfil();
}

function ouvrirModificationProfil() {
    document.getElementById('profile-view').hidden = true;
    document.getElementById('profile-edit').hidden = false;
}

function fermerModificationProfil() {
    document.getElementById('profile-view').hidden = false;
    document.getElementById('profile-edit').hidden = true;
}

function annulerModificationProfil() {
    fermerModificationProfil();
    if (studentProfile) {
        document.getElementById('profil-edit-nom').value = studentProfile.nom;
        document.getElementById('profil-edit-prenom').value = studentProfile.prenom;
        document.getElementById('profil-edit-email').value = studentProfile.email;
        document.getElementById('profil-edit-filiere').value = studentProfile.id_filiere;
        document.getElementById('profil-edit-niveau').value = studentProfile.niveau;
    }
}

document.getElementById('form-plainte').addEventListener('submit', async event => {
    event.preventDefault();
    const titre = document.getElementById('titre-plainte').value.trim();
    const description = document.getElementById('description').value.trim();
    if (!description) return notifier('Veuillez décrire votre plainte avant de l’envoyer.', 'error');
    try {
        const response = await apiStudent.post('/api/plaintes', { titre, description });
        document.getElementById('titre-plainte').value = '';
        document.getElementById('description').value = '';
        document.getElementById('description-count').textContent = '0';
        notifier(response.data.message, 'success');
        await chargerHistoriqueEtudiant();
    } catch (error) {
        notifier(error.response?.data?.message || 'Impossible d’envoyer la plainte.');
    }
});

document.getElementById('description').addEventListener('input', event => {
    document.getElementById('description-count').textContent = event.target.value.length;
});

document.getElementById('form-profil').addEventListener('submit', async event => {
    event.preventDefault();
    const payload = {
        nom: document.getElementById('profil-edit-nom').value.trim(),
        prenom: document.getElementById('profil-edit-prenom').value.trim(),
        email: document.getElementById('profil-edit-email').value.trim(),
        niveau: document.getElementById('profil-edit-niveau').value,
        id_filiere: Number(document.getElementById('profil-edit-filiere').value)
    };
    try {
        const response = await apiStudent.patch('/api/etudiant/profil', payload);
        await chargerProfilEtudiant();
        fermerModificationProfil();
        notifier(response.data.message, 'success');
    } catch (error) {
        notifier(error.response?.data?.message || 'Impossible de modifier le profil.');
    }
});

function deconnexion() {
    localStorage.removeItem('token_etudiant');
    localStorage.removeItem('utilisateur');
    window.location.href = '/connexion.html';
}

chargerProfilEtudiant().catch(error => {
    if (error.response?.status === 401) deconnexion();
    else notifier(error.response?.data?.message || 'Erreur de chargement du profil.');
});
