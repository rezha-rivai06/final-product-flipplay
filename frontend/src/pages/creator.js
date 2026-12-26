import { apiRequest } from '../services/api.js';
import { getToken, redirectToLogin } from '../services/storage.js';
import {
    bindMobileDrawer,
    clearFieldErrors,
    renderFieldErrors,
    renderNavbar,
    setStatus,
    syncCurrentUser,
} from '../utils/dom.js';

const guardStatus = document.querySelector('#guard-status');
const forbiddenPanel = document.querySelector('#forbidden-panel');
const studioWorkspace = document.querySelector('#studio-workspace');

const mediaForm = document.querySelector('#media-form');
const formModeTitle = document.querySelector('#form-mode-title');
const studioFormStatus = document.querySelector('#studio-form-status');
const submitBtn = document.querySelector('#media-submit-btn');
const cancelEditBtn = document.querySelector('#cancel-edit-btn');

const typeSelect = document.querySelector('#type');
const movieFields = document.querySelector('#movie-fields');
const animeFields = document.querySelector('#anime-fields');

const studioCount = document.querySelector('#studio-count');
const studioListStatus = document.querySelector('#studio-list-status');
const studioMediaGrid = document.querySelector('#studio-media-grid');

const FORM_FIELDS = [
    'title',
    'type',
    'genre',
    'rating',
    'release_year',
    'duration_minutes',
    'director',
    'total_episodes',
    'studio',
    'file_path',
];

let editingMediaId = null;

function toggleTypeFields(selectedType) {
    const isMovie = selectedType === 'movie';
    movieFields.classList.toggle('is-hidden', !isMovie);
    animeFields.classList.toggle('is-hidden', isMovie);
}

function resetFormMode() {
    editingMediaId = null;
    mediaForm.reset();
    toggleTypeFields(typeSelect.value);
    clearFieldErrors(FORM_FIELDS);
    formModeTitle.textContent = 'Tambah Konten Baru';
    submitBtn.textContent = 'Publikasikan Konten';
    cancelEditBtn.classList.add('is-hidden');
}

function enterEditMode(media) {
    editingMediaId = media.id;
    clearFieldErrors(FORM_FIELDS);
    setStatus(studioFormStatus, '');

    document.querySelector('#title').value = media.title ?? '';
    typeSelect.value = media.type ?? 'movie';
    toggleTypeFields(typeSelect.value);
    document.querySelector('#genre').value = media.genre ?? '';
    document.querySelector('#rating').value = media.rating ?? '';
    document.querySelector('#release_year').value = media.release_year ?? '';
    document.querySelector('#duration_minutes').value = media.duration_minutes ?? '';
    document.querySelector('#director').value = media.director ?? '';
    document.querySelector('#total_episodes').value = media.total_episodes ?? '';
    document.querySelector('#studio').value = media.studio ?? '';
    document.querySelector('#file_path').value = '';

    formModeTitle.textContent = `Edit Konten #${media.id}`;
    submitBtn.textContent = 'Simpan Perubahan';
    cancelEditBtn.classList.remove('is-hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function createStudioCard(media) {
    const card = document.createElement('article');
    card.className = 'media-card';

    const coverWrap = document.createElement('div');
    coverWrap.className = 'media-cover-wrap';

    if (media.file_url) {
        const img = document.createElement('img');
        img.className = 'media-cover';
        img.src = media.file_url;
        img.alt = media.title;
        coverWrap.appendChild(img);
    } else {
        const placeholder = document.createElement('span');
        placeholder.className = 'media-cover-placeholder';
        placeholder.textContent = 'Tanpa Cover';
        coverWrap.appendChild(placeholder);
    }

    const body = document.createElement('div');
    body.className = 'media-body';

    const eyebrow = document.createElement('div');
    eyebrow.className = 'media-eyebrow';

    const typeSpan = document.createElement('span');
    typeSpan.textContent = `${media.type} | ${media.release_year}`;

    const ratingSpan = document.createElement('span');
    ratingSpan.textContent = `Rating ${media.rating}`;

    eyebrow.append(typeSpan, ratingSpan);

    const titleEl = document.createElement('h3');
    titleEl.className = 'media-title';
    titleEl.textContent = media.title;

    const genreEl = document.createElement('p');
    genreEl.className = 'media-genre';
    genreEl.textContent = media.genre;

    const actions = document.createElement('div');
    actions.className = 'media-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn-secondary btn-sm';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => enterEditMode(media));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn-danger btn-sm';
    deleteBtn.textContent = 'Hapus';
    deleteBtn.addEventListener('click', () => deleteStudioMedia(media.id, deleteBtn));

    actions.append(editBtn, deleteBtn);

    if (media.file_url) {
        const fileLink = document.createElement('a');
        fileLink.className = 'media-url-link';
        fileLink.href = media.file_url;
        fileLink.target = '_blank';
        fileLink.rel = 'noopener noreferrer';
        fileLink.textContent = 'Lihat URL';
        actions.appendChild(fileLink);
    }

    body.append(eyebrow, titleEl, genreEl, actions);
    card.append(coverWrap, body);
    return card;
}

async function fetchStudioMedia() {
    setStatus(studioListStatus, 'Memuat konten Creator Studio...');

    try {
        const result = await apiRequest('/creator/media', { auth: true });

        if (result.status === 401) {
            window.location.href = '/login.html';
            return;
        }

        if (result.status === 403) {
            studioWorkspace.classList.add('is-hidden');
            forbiddenPanel.classList.remove('is-hidden');
            return;
        }

        if (!result.ok) {
            setStatus(studioListStatus, 'Gagal memuat konten Creator Studio.', 'error');
            return;
        }

        const items = result.data?.data ?? [];
        studioMediaGrid.replaceChildren();
        studioCount.textContent = `${items.length} konten`;

        if (items.length === 0) {
            setStatus(studioListStatus, 'Belum ada konten yang dipublikasikan.');
            return;
        }

        setStatus(studioListStatus, '');
        const fragment = document.createDocumentFragment();
        items.forEach((item) => fragment.appendChild(createStudioCard(item)));
        studioMediaGrid.appendChild(fragment);
    } catch {
        setStatus(studioListStatus, 'Gagal terhubung ke server API.', 'error');
    }
}

async function handleMediaSubmit(event) {
    event.preventDefault();
    clearFieldErrors(FORM_FIELDS);
    setStatus(studioFormStatus, editingMediaId ? 'Menyimpan perubahan...' : 'Mengunggah konten...');

    const formData = new FormData(event.target);
    const isMovie = formData.get('type') === 'movie';

    if (isMovie) {
        formData.delete('total_episodes');
        formData.delete('studio');
    } else {
        formData.delete('duration_minutes');
        formData.delete('director');
    }

    if (formData.get('file_path')?.size === 0) {
        formData.delete('file_path');
    }

    if (editingMediaId) {
        formData.append('_method', 'PATCH');
    }

    submitBtn.disabled = true;
    const endpoint = editingMediaId ? `/creator/media/${editingMediaId}` : '/creator/media';

    try {
        const result = await apiRequest(endpoint, {
            method: 'POST',
            auth: true,
            body: formData,
        });

        if (result.status === 401) {
            window.location.href = '/login.html';
            return;
        }

        if (result.status === 403) {
            setStatus(
                studioFormStatus,
                'Akses ditolak: hanya role creator yang diizinkan.',
                'error',
            );
            return;
        }

        if (result.status === 422) {
            setStatus(studioFormStatus, 'Periksa kembali input formulir.', 'error');
            renderFieldErrors(result.data?.errors);
            return;
        }

        if (!result.ok) {
            setStatus(studioFormStatus, result.data?.message || 'Gagal menyimpan konten.', 'error');
            return;
        }

        const successMessage = editingMediaId
            ? 'Konten berhasil diperbarui.'
            : 'Konten baru berhasil dipublikasikan.';

        resetFormMode();
        setStatus(studioFormStatus, successMessage, 'success');
        await fetchStudioMedia();
    } catch {
        setStatus(studioFormStatus, 'Gagal terhubung ke server API.', 'error');
    } finally {
        submitBtn.disabled = false;
    }
}

async function deleteStudioMedia(mediaId, buttonEl) {
    if (!confirm('Yakin hapus konten ini?')) return;

    buttonEl.disabled = true;
    buttonEl.textContent = 'Menghapus...';

    try {
        const result = await apiRequest(`/creator/media/${mediaId}`, {
            method: 'DELETE',
            auth: true,
        });

        if (result.status === 401) {
            window.location.href = '/login.html';
            return;
        }

        if (result.status === 403) {
            setStatus(
                studioListStatus,
                'Akses ditolak: Anda tidak berhak menghapus konten ini.',
                'error',
            );
            return;
        }

        if (!result.ok) {
            setStatus(studioListStatus, result.data?.message || 'Gagal menghapus konten.', 'error');
            return;
        }

        if (editingMediaId === mediaId) {
            resetFormMode();
        }

        await fetchStudioMedia();
    } catch {
        setStatus(studioListStatus, 'Gagal terhubung ke server API.', 'error');
    } finally {
        buttonEl.disabled = false;
        buttonEl.textContent = 'Hapus';
    }
}

typeSelect.addEventListener('change', () => toggleTypeFields(typeSelect.value));
cancelEditBtn.addEventListener('click', () => {
    resetFormMode();
    setStatus(studioFormStatus, '');
});
mediaForm.addEventListener('submit', handleMediaSubmit);

async function initializeStudio() {
    bindMobileDrawer();
    setStatus(guardStatus, 'Memverifikasi sesi dan hak akses...');

    if (!getToken()) {
        redirectToLogin('Silakan login untuk membuka Creator Studio.');
        return;
    }

    const user = await syncCurrentUser();
    renderNavbar(user, 'creator');

    if (!user) {
        redirectToLogin('Sesi berakhir, silakan login kembali.');
        return;
    }

    setStatus(guardStatus, '');

    if (user.role !== 'creator') {
        redirectToLogin('Akses ditolak: Creator Studio khusus role creator.');
        return;
    }

    studioWorkspace.classList.remove('is-hidden');
    toggleTypeFields(typeSelect.value);
    await fetchStudioMedia();
}

initializeStudio();
