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
import { escapeHtml } from '../utils/html.js';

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
let studioMediaList = [];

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

function fillForm(media) {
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

function renderStudioList(mediaList) {
    studioMediaGrid.innerHTML = mediaList
        .map((media) => {
            const title = escapeHtml(media.title);
            const genre = escapeHtml(media.genre);
            const coverUrl = escapeHtml(media.file_url);
            const typeAndYear = escapeHtml(`${media.type} | ${media.release_year}`);

            const cover = media.file_url
                ? `<img class="media-cover" src="${coverUrl}" alt="${title}">`
                : `<span class="media-cover-placeholder">Tanpa Cover</span>`;
            const coverLink = media.file_url
                ? `<a class="media-url-link" href="${coverUrl}" target="_blank" rel="noopener noreferrer">Lihat URL</a>`
                : '';

            return `
                <article class="media-card">
                    <div class="media-cover-wrap">${cover}</div>
                    <div class="media-body">
                        <div class="media-eyebrow">
                            <span>${typeAndYear}</span>
                            <span>Rating ${escapeHtml(media.rating)}</span>
                        </div>
                        <h3 class="media-title">${title}</h3>
                        <p class="media-genre">${genre}</p>
                        <div class="media-actions">
                            <button type="button" class="btn-secondary btn-sm" data-action="edit" data-id="${media.id}">Edit</button>
                            <button type="button" class="btn-danger btn-sm" data-action="delete" data-id="${media.id}">Hapus</button>
                            ${coverLink}
                        </div>
                    </div>
                </article>`;
        })
        .join('');
}

async function fetchStudioMedia() {
    setStatus(studioListStatus, 'Memuat konten Creator Studio...');

    try {
        const response = await apiRequest('/creator/media', { auth: true });

        if (response.status === 401) {
            window.location.href = '/login.html';
            return;
        }

        if (response.status === 403) {
            studioWorkspace.classList.add('is-hidden');
            forbiddenPanel.classList.remove('is-hidden');
            return;
        }

        if (!response.ok) {
            setStatus(studioListStatus, 'Gagal memuat konten Creator Studio.', 'error');
            return;
        }

        studioMediaList = response.data?.data ?? [];
        studioCount.textContent = `${studioMediaList.length} konten`;
        renderStudioList(studioMediaList);
        setStatus(
            studioListStatus,
            studioMediaList.length ? '' : 'Belum ada konten yang dipublikasikan.',
        );
    } catch {
        setStatus(studioListStatus, 'Gagal terhubung ke server API.', 'error');
    }
}

async function saveMedia(event) {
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
        const response = await apiRequest(endpoint, {
            method: 'POST',
            auth: true,
            body: formData,
        });

        if (response.status === 401) {
            window.location.href = '/login.html';
            return;
        }

        if (response.status === 403) {
            setStatus(
                studioFormStatus,
                'Akses ditolak: hanya role creator yang diizinkan.',
                'error',
            );
            return;
        }

        if (response.status === 422) {
            setStatus(studioFormStatus, 'Periksa kembali input formulir.', 'error');
            renderFieldErrors(response.data?.errors);
            return;
        }

        if (!response.ok) {
            setStatus(
                studioFormStatus,
                response.data?.message || 'Gagal menyimpan konten.',
                'error',
            );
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

async function deleteMedia(mediaId, button) {
    if (!confirm('Yakin hapus konten ini?')) return;

    button.disabled = true;
    button.textContent = 'Menghapus...';

    try {
        const response = await apiRequest(`/creator/media/${mediaId}`, {
            method: 'DELETE',
            auth: true,
        });

        if (response.status === 401) {
            window.location.href = '/login.html';
            return;
        }

        if (response.status === 403) {
            setStatus(
                studioListStatus,
                'Akses ditolak: Anda tidak berhak menghapus konten ini.',
                'error',
            );
            return;
        }

        if (!response.ok) {
            setStatus(
                studioListStatus,
                response.data?.message || 'Gagal menghapus konten.',
                'error',
            );
            return;
        }

        if (editingMediaId === mediaId) {
            resetFormMode();
        }

        await fetchStudioMedia();
    } catch {
        setStatus(studioListStatus, 'Gagal terhubung ke server API.', 'error');
    } finally {
        button.disabled = false;
        button.textContent = 'Hapus';
    }
}

typeSelect.addEventListener('change', () => toggleTypeFields(typeSelect.value));
cancelEditBtn.addEventListener('click', () => {
    resetFormMode();
    setStatus(studioFormStatus, '');
});
mediaForm.addEventListener('submit', saveMedia);
studioMediaGrid.addEventListener('click', handleStudioClick);

function handleStudioClick(event) {
    const button = event.target.closest('[data-action]');
    if (!button) return;

    const mediaId = Number(button.dataset.id);

    if (button.dataset.action === 'edit') {
        fillForm(studioMediaList.find((media) => media.id === mediaId));
    } else {
        deleteMedia(mediaId, button);
    }
}

async function init() {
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

init();
