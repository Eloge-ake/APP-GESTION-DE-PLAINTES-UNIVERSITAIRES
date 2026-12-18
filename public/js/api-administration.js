const apiManagement = axios.create({ baseURL: '' });

apiManagement.interceptors.request.use(config => {
    const token = localStorage.getItem('token_responsable');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

let compte = null;
let plaintes = [];
let plainteASupprimer = null;

function escapeHtml(value) {
    const div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
}

function statutLabel(statut) {
    return { en_attente: 'En attente', en_cours: 'En cours', traitee: 'Résolue', rejetee: 'Rejetée' }[statut] || statut;
}

async function chargerCompte() {
    const response = await apiManagement.get('/responsable/page');
    compte = response.data.utilisateur;

    document.getElementById('sidebar-nom').textContent = `${compte.prenom} ${compte.nom}`;
    document.querySelector('.sidebar-bottom .user-info p').textContent =
        compte.role === 'administrateur' ? 'Administrateur' : 'Responsable pédagogique';
    document.getElementById('profil-role').textContent =
        compte.role === 'administrateur' ? 'Administrateur' : 'Responsable pédagogique';
    document.getElementById('profil-role-profile').textContent =
        compte.role === 'administrateur' ? 'Administrateur' : 'Responsable pédagogique';
    document.getElementById('profil-role-detail').textContent =
        compte.role === 'administrateur' ? 'Administrateur' : 'Responsable pédagogique';

    document.getElementById('profil-nom').textContent = compte.nom;
    document.getElementById('profil-prenom').textContent = compte.prenom;
    document.getElementById('profil-email').textContent = compte.email;
    document.getElementById('profil-filiere').textContent = compte.filiere || 'Toutes les filières';
    document.getElementById('profil-annee').textContent = compte.role === 'administrateur' ? 'Toutes les filières' : 'Gestion de filière';
    document.getElementById('profil-nom-complet').textContent = `${compte.prenom} ${compte.nom}`;
    document.getElementById('profil-initiales').textContent = `${compte.prenom[0] || ''}${compte.nom[0] || ''}`.toUpperCase();
    document.querySelector('.user-avatar').textContent = document.getElementById('profil-initiales').textContent;
}

async function chargerPlaintes() {
    const url = compte.role === 'administrateur'
        ? '/api/admin/plaintes'
        : '/api/responsable/plaintes';
    const response = await apiManagement.get(url);
    plaintes = response.data;
    actualiserStatistiques();
    afficherPlaintesAttente();
    afficherPlaintesResolues();
}

function actualiserStatistiques() {
    const attente = plaintes.filter(p => p.statut !== 'traitee' && p.statut !== 'rejetee');
    const resolues = plaintes.filter(p => p.statut === 'traitee');
    document.getElementById('count-attente').textContent = attente.length;
    document.getElementById('count-resolues').textContent = resolues.length;
    document.getElementById('total-attente').textContent = attente.length;
    document.getElementById('total-resolues').textContent = resolues.length;
    document.getElementById('total-plaintes').textContent = plaintes.length;
    document.getElementById('total-resolues-page').textContent = resolues.length;
    document.getElementById('total-plaintes-page').textContent = plaintes.length;
}

function afficherListe(containerId, liste, avecDetails) {
    const listeElement = document.getElementById(containerId);
    if (!liste.length) {
        listeElement.innerHTML = '<div class="empty-message"><h3>Aucune plainte</h3></div>';
        return;
    }

    listeElement.innerHTML = liste.map(plainte => `
        <div class="plainte-card" ${avecDetails ? `onclick="ouvrirPlainte(${plainte.id_plainte})"` : ''}>
            <div class="plainte-content">
                <h3>${escapeHtml(plainte.titre)}</h3>
                <p>${escapeHtml(plainte.description)}</p>
                <div class="plainte-meta">
                    ${compte.role === 'administrateur'
                        ? `<small><strong>Émetteur :</strong> ${escapeHtml(plainte.etudiant_prenom)} ${escapeHtml(plainte.etudiant_nom)} — ${escapeHtml(plainte.etudiant_email)} (ID ${plainte.id_etudiant})</small>`
                        : '<small><strong>Émetteur :</strong> Anonyme</small>'}
                    <small>${escapeHtml(plainte.nom_filiere)} — ${new Date(plainte.date_depot).toLocaleDateString('fr-FR')}</small>
                </div>
            </div>
            <span class="statut en-cours">${statutLabel(plainte.statut)}</span>
            ${compte.role === 'administrateur' ? `<button type="button" class="plainte-delete-button" aria-label="Supprimer la plainte numéro ${plainte.id_plainte}" onclick="event.stopPropagation(); demanderSuppressionPlainte(${plainte.id_plainte})"><i class="fa-regular fa-trash-can" aria-hidden="true"></i><span>Supprimer</span></button>` : ''}
        </div>`).join('');
}

function afficherPlaintesAttente() {
    const liste = plaintes.filter(p => p.statut !== 'traitee' && p.statut !== 'rejetee');
    document.getElementById('resultat-attente').textContent = `${liste.length} plainte(s)`;
    afficherListe('liste-attente', liste, true);
    document.getElementById('details-plainte').innerHTML = '';
}

function afficherPlaintesResolues() {
    const liste = plaintes.filter(p => p.statut === 'traitee' || p.statut === 'rejetee');
    document.getElementById('resultat-resolues').textContent = `${liste.length} plainte(s)`;
    afficherListe('liste-resolues', liste, false);
}

function ouvrirPlainte(id) {
    const plainte = plaintes.find(p => p.id_plainte === id);
    if (!plainte) return;

    const identite = compte.role === 'administrateur'
        ? `<p><strong>Émetteur :</strong> ${escapeHtml(plainte.etudiant_prenom)} ${escapeHtml(plainte.etudiant_nom)}</p>
           <p><strong>Email :</strong> ${escapeHtml(plainte.etudiant_email)}</p>
           <p><strong>ID étudiant :</strong> ${plainte.id_etudiant}</p>`
        : '<p><strong>Émetteur :</strong> Anonyme</p>';

    document.getElementById('details-plainte').innerHTML = `
        <div class="detail-plainte">
            <div class="detail-header"><h2>Détails de la plainte</h2><button class="close-detail" aria-label="Fermer les détails" onclick="document.getElementById('details-plainte').innerHTML=''"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div>
            <div class="detail-info">
                ${identite}
                <p><strong>Filière :</strong> ${escapeHtml(plainte.nom_filiere)}</p>
                <p><strong>Date :</strong> ${new Date(plainte.date_depot).toLocaleString('fr-FR')}</p>
            </div>
            <div class="detail-description"><h3>${escapeHtml(plainte.titre)}</h3><p>${escapeHtml(plainte.description)}</p></div>
            <div class="status-form">
                <label for="nouveau-statut">Modifier le statut</label>
                <select id="nouveau-statut">
                    <option value="en_attente">En attente</option>
                    <option value="en_cours">En cours</option>
                    <option value="traitee">Résolue</option>
                    <option value="rejetee">Rejetée</option>
                </select>
                <label for="reponse-plainte">Réponse</label>
                <textarea id="reponse-plainte" rows="4">${escapeHtml(plainte.reponse || '')}</textarea>
                <div class="detail-actions">
                    <button class="btn-valider" onclick="validerStatut(${id})"><i class="fa-solid fa-check" aria-hidden="true"></i> Valider</button>
                    <button class="btn-annuler" onclick="document.getElementById('details-plainte').innerHTML=''"><i class="fa-solid fa-xmark" aria-hidden="true"></i> Annuler</button>
                </div>
            </div>
        </div>`;
    document.getElementById('nouveau-statut').value = plainte.statut;
}

async function validerStatut(id) {
    try {
        const response = await apiManagement.patch(`/api/plaintes/${id}/statut`, {
            statut: document.getElementById('nouveau-statut').value,
            reponse: document.getElementById('reponse-plainte').value
        });
        notifier(response.data.message, 'success');
        await chargerPlaintes();
    } catch (error) {
        notifier(error.response?.data?.message || 'Impossible de modifier la plainte.');
    }
}

function demanderSuppressionPlainte(id) {
    if (compte?.role !== 'administrateur') return;
    plainteASupprimer = Number(id);
    document.getElementById('delete-complaint-dialog').showModal();
    document.getElementById('cancel-delete-complaint').focus();
}

function annulerSuppressionPlainte() {
    plainteASupprimer = null;
    document.getElementById('delete-complaint-dialog').close();
}

async function supprimerPlainte() {
    if (compte?.role !== 'administrateur' || !Number.isInteger(plainteASupprimer)) return;

    const button = document.getElementById('confirm-delete-complaint');
    button.disabled = true;
    try {
        const response = await apiManagement.delete(`/api/admin/plaintes/${plainteASupprimer}`);
        document.getElementById('delete-complaint-dialog').close();
        plainteASupprimer = null;
        notifier(response.data.message, 'success');
        await chargerPlaintes();
    } catch (error) {
        notifier(error.response?.data?.message || 'Impossible de supprimer la plainte.');
    } finally {
        button.disabled = false;
    }
}

function afficherPage(page, bouton) {
    document.querySelectorAll('.page').forEach(element => element.classList.remove('active-page'));
    document.querySelectorAll('.nav-link').forEach(element => element.classList.remove('active'));
    document.getElementById(`page-${page}`).classList.add('active-page');
    if (bouton) bouton.classList.add('active');
    document.getElementById('breadcrumb-page').textContent = page === 'attente' ? 'Plaintes en attente' : 'Plaintes résolues';
}

function afficherProfil() {
    document.querySelectorAll('.page').forEach(element => element.classList.remove('active-page'));
    document.querySelectorAll('.nav-link').forEach(element => element.classList.remove('active'));
    document.getElementById('page-profil').classList.add('active-page');
    document.getElementById('breadcrumb-page').textContent = 'Mon profil';
}

function deconnexion() {
    const dialog = document.getElementById('logout-confirmation');
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('.logout-cancel').focus();
}

function annulerDeconnexion() {
    document.getElementById('logout-confirmation').close();
}

function confirmerDeconnexion() {
    localStorage.removeItem('token_responsable');
    localStorage.removeItem('utilisateur');
    window.location.replace('/connexion.html');
}

(async function initialiser() {
    try {
        await chargerCompte();
        await chargerPlaintes();
    } catch (error) {
        console.error(error);
        localStorage.removeItem('token_responsable');
        localStorage.removeItem('utilisateur');
        window.location.href = '/connexion.html';
    }
})();
