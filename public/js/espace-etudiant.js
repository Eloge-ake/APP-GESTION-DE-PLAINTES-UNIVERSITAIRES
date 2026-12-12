const api = '/api';
const tokenEtudiant = localStorage.getItem('token_etudiant');
if (!tokenEtudiant) window.location.href = '/index.html';
const axiosAuth = axios.create({ baseURL: api, headers: { Authorization: `Bearer ${tokenEtudiant}` } });

let etudiant;

function texteStatut(statut) {
    return { en_attente: 'En attente', en_cours: 'En cours', traitee: 'Résolue', rejetee: 'Rejetée' }[statut] || statut;
}

async function chargerEtudiant() {
    try {
        const [profil, plaintes, filieres] = await Promise.all([
            axiosAuth.get('/etudiant/me'),
            axiosAuth.get('/etudiant/plaintes'),
            axios.get('/api/filieres')
        ]);
        etudiant = profil.data.utilisateur;
        afficherProfil(etudiant);
        chargerFilieres(filieres.data);
        afficherHistorique(plaintes.data);
    } catch (error) {
        if (error.response?.status === 401) deconnexion();
        else alert(error.response?.data?.message || 'Erreur de chargement.');
    }
}

function afficherProfil(u) {
    document.getElementById('sidebar-nom').textContent = `${u.prenom} ${u.nom}`;
    document.getElementById('prenom-bienvenue').textContent = u.prenom;
    document.getElementById('profil-nom').textContent = u.nom;
    document.getElementById('profil-prenom').textContent = u.prenom;
    document.getElementById('profil-email').textContent = u.email;
    document.getElementById('profil-filiere').textContent = u.nom_filiere;
    document.getElementById('profil-annee').textContent = u.niveau;

    document.getElementById('profil-edit-nom').value = u.nom;
    document.getElementById('profil-edit-prenom').value = u.prenom;
    document.getElementById('profil-edit-email').value = u.email;
    document.getElementById('profil-edit-niveau').value = u.niveau;
    document.getElementById('profil-edit-filiere').value = u.id_filiere;
}

function chargerFilieres(rows) {
    const select = document.getElementById('profil-edit-filiere');
    select.innerHTML = rows.map(f => `<option value="${f.id_filiere}">${f.nom_filiere}</option>`).join('');
    if (etudiant) select.value = etudiant.id_filiere;
}

function afficherHistorique(rows) {
    const liste = document.getElementById('liste-plaintes');
    if (!rows.length) {
        liste.innerHTML = '<div class="empty-message">Vous n’avez pas encore envoyé de plainte.</div>';
        return;
    }
    liste.innerHTML = rows.map(p => `
        <div class="plainte-card">
            <div>
                <h3>${escapeHtml(p.titre)}</h3>
                <p class="plainte-description">${escapeHtml(p.description)}</p>
                ${p.reponse ? `<p><strong>Réponse :</strong> ${escapeHtml(p.reponse)}</p>` : ''}
                <p class="plainte-date">Envoyée le ${new Date(p.date_depot).toLocaleString('fr-FR')}</p>
            </div>
            <span class="statut ${p.statut === 'traitee' ? 'resolu' : 'en-cours'}">${texteStatut(p.statut)}</span>
        </div>
    `).join('');
}

function escapeHtml(value) {
    const div = document.createElement('div');
    div.textContent = value || '';
    return div.innerHTML;
}

function afficherPage(page, bouton) {
    document.querySelectorAll('.page').forEach(el => el.classList.remove('active-page'));
    document.querySelectorAll('.nav-link').forEach(el => el.classList.remove('active'));
    document.getElementById(`page-${page}`).classList.add('active-page');
    if (bouton) bouton.classList.add('active');
}

function afficherProfilPage() {
    document.querySelectorAll('.page').forEach(el => el.classList.remove('active-page'));
    document.querySelectorAll('.nav-link').forEach(el => el.classList.remove('active'));
    document.getElementById('page-profil').classList.add('active-page');
}

// Correction robuste du changement de page du profil
function afficherProfil() { afficherProfilPage(); }

document.getElementById('form-plainte').addEventListener('submit', async event => {
    event.preventDefault();
    const description = document.getElementById('description').value.trim();
    if (!description) return alert('Veuillez écrire votre plainte.');
    try {
        await axiosAuth.post('/etudiant/plaintes', { titre: 'Plainte étudiante', description });
        document.getElementById('description').value = '';
        alert('Votre plainte a été envoyée au responsable de votre filière.');
        const reponse = await axiosAuth.get('/etudiant/plaintes');
        afficherHistorique(reponse.data);
    } catch (error) {
        alert(error.response?.data?.message || 'Erreur lors de l’envoi.');
    }
});

document.getElementById('form-profil').addEventListener('submit', async event => {
    event.preventEvent?.();
    event.preventDefault();
    const payload = {
        nom: document.getElementById('profil-edit-nom').value,
        prenom: document.getElementById('profil-edit-prenom').value,
        email: document.getElementById('profil-edit-email').value,
        niveau: document.getElementById('profil-edit-niveau').value,
        id_filiere: Number(document.getElementById('profil-edit-filiere').value),
        mot_de_passe: document.getElementById('profil-edit-password').value || undefined
    };
    try {
        const reponse = await axiosAuth.put('/etudiant/profil', payload);
        etudiant = reponse.data.utilisateur;
        afficherProfil(etudiant);
        document.getElementById('profil-edit-password').value = '';
        alert(reponse.data.message);
    } catch (error) {
        alert(error.response?.data?.message || 'Erreur lors de la mise à jour.');
    }
});

function deconnexion() {
    localStorage.removeItem('token_etudiant');
    localStorage.removeItem('etudiant');
    window.location.href = '/index.html';
}

chargerEtudiant();
