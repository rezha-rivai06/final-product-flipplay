import { apiRequest } from '../services/api.js';
import { bindMobileDrawer, renderNavbar, setStatus, syncCurrentUser } from '../utils/dom.js';

const searchForm = document.querySelector('#search-form');
const searchInput = document.querySelector('#search-input');
const resetSearchBtn = document.querySelector('#reset-search-btn');
const catalogStatus = document.querySelector('#catalog-status');
const catalogCount = document.querySelector('#catalog-count');
const mediaGrid = document.querySelector('#media-grid');

const collectionSection = document.querySelector('#collection-section');
const collectionStatus = document.querySelector('#collection-status');
const collectionCount = document.querySelector('#collection-count');
const collectionGrid = document.querySelector('#collection-grid');

let activeUser = null;
let collectionIds = new Set();

function formatMediaSpecs(media) {
    if (media.type === 'movie') {
        const parts = [];
        if (media.director) parts.push(`Sutradara: ${media.director}`);
        if (media.duration_minutes) parts.push(`${media.duration_minutes} menit`);
        return parts.join(' | ');
    }

    const parts = [];
    if (media.studio) parts.push(`Studio: ${media.studio}`);
    if (media.total_episodes) parts.push(`${media.total_episodes} episode`);
    return parts.join(' | ');
}

function createMediaCard(media, mode = 'catalog') {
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
        placeholder.textContent = media.type || 'Media';
        coverWrap.appendChild(placeholder);
    }

    const body = document.createElement('div');
    body.className = 'media-body';

    const eyebrow = document.createElement('div');
    eyebrow.className = 'media-eyebrow';

    const typeLabel = document.createElement('span');
    typeLabel.textContent = `${media.type} | ${media.release_year}`;

    const ratingLabel = document.createElement('span');
    ratingLabel.textContent = `Rating ${media.rating}`;

    eyebrow.append(typeLabel, ratingLabel);

    const titleEl = document.createElement('h3');
    titleEl.className = 'media-title';
    titleEl.textContent = media.title;

    const genreEl = document.createElement('p');
    genreEl.className = 'media-genre';
    genreEl.textContent = media.genre;

    const specsEl = document.createElement('p');
    specsEl.className = 'media-specs';
    specsEl.textContent = formatMediaSpecs(media);

    body.append(eyebrow, titleEl, genreEl, specsEl);

    if (media.creator?.name) {
        const creatorEl = document.createElement('p');
        creatorEl.className = 'media-specs';
        creatorEl.textContent = `Creator: ${media.creator.name}`;
        body.appendChild(creatorEl);
    }

    const actions = document.createElement('div');
    actions.className = 'media-actions';

    if (activeUser) {
        const isSaved = mode === 'collection' || collectionIds.has(media.id);
        const actionBtn = document.createElement('button');
        actionBtn.type = 'button';
        actionBtn.className = isSaved ? 'btn-danger btn-sm' : 'btn-primary btn-sm';
        actionBtn.textContent = isSaved ? 'Hapus dari Daftar' : '+ Daftar Saya';
        actionBtn.addEventListener('click', () => {
            if (isSaved) {
                removeFromCollection(media.id, actionBtn);
            } else {
                addToCollection(media.id, actionBtn);
            }
        });
        actions.appendChild(actionBtn);
    }

    if (media.file_url) {
        const fileLink = document.createElement('a');
        fileLink.className = 'media-url-link';
        fileLink.href = media.file_url;
        fileLink.target = '_blank';
        fileLink.rel = 'noopener noreferrer';
        fileLink.textContent = 'Buka Cover';
        actions.appendChild(fileLink);
    }

    if (actions.childNodes.length > 0) {
        body.appendChild(actions);
    }

    card.append(coverWrap, body);
    return card;
}

async function fetchCatalog(keyword = '') {
    const searchBtn = searchForm.querySelector('button[type="submit"]');
    searchBtn.disabled = true;
    setStatus(catalogStatus, 'Memuat katalog FlipPlay...');

    try {
        const query = keyword ? `?search=${encodeURIComponent(keyword)}` : '';
        const result = await apiRequest(`/media${query}`);

        if (!result.ok) {
            setStatus(catalogStatus, 'Gagal memuat katalog dari server.', 'error');
            return;
        }

        const items = result.data?.data ?? [];
        mediaGrid.replaceChildren();
        catalogCount.textContent = `${items.length} media`;

        if (items.length === 0) {
            setStatus(catalogStatus, keyword ? `Tidak ada media untuk kata kunci "${keyword}".` : 'Belum ada media tersedia.');
            return;
        }

        setStatus(catalogStatus, '');
        const fragment = document.createDocumentFragment();
        items.forEach((item) => fragment.appendChild(createMediaCard(item, 'catalog')));
        mediaGrid.appendChild(fragment);
    } catch {
        mediaGrid.replaceChildren();
        catalogCount.textContent = '0 media';
        setStatus(catalogStatus, 'Tidak dapat terhubung ke server API. Periksa backend atau konfigurasi CORS.', 'error');
    } finally {
        searchBtn.disabled = false;
    }
}

async function fetchUserCollection() {
    if (!activeUser) {
        collectionSection.classList.add('is-hidden');
        return;
    }

    collectionSection.classList.remove('is-hidden');
    setStatus(collectionStatus, 'Memuat daftar koleksi Anda...');

    try {
        const result = await apiRequest(`/users/${activeUser.id}/collection`, { auth: true });

        if (result.status === 401) {
            window.location.href = '/login.html';
            return;
        }

        if (!result.ok) {
            setStatus(collectionStatus, 'Gagal memuat koleksi pengguna.', 'error');
            return;
        }

        const savedItems = result.data?.data?.media ?? [];
        collectionIds = new Set(savedItems.map((item) => item.id));
        collectionGrid.replaceChildren();
        collectionCount.textContent = `${savedItems.length} media`;

        if (savedItems.length === 0) {
            setStatus(collectionStatus, 'Daftar koleksi Anda masih kosong.');
            return;
        }

        setStatus(collectionStatus, '');
        const fragment = document.createDocumentFragment();
        savedItems.forEach((item) => fragment.appendChild(createMediaCard(item, 'collection')));
        collectionGrid.appendChild(fragment);
    } catch {
        setStatus(collectionStatus, 'Gagal terhubung ke server saat memuat koleksi.', 'error');
    }
}

async function addToCollection(mediaId, buttonEl) {
    buttonEl.disabled = true;
    buttonEl.textContent = 'Menyimpan...';

    try {
        const result = await apiRequest(`/users/${activeUser.id}/collection`, {
            method: 'POST',
            auth: true,
            body: { media_id: mediaId },
        });

        if (result.status === 401) {
            window.location.href = '/login.html';
            return;
        }

        if (!result.ok) {
            setStatus(catalogStatus, result.data?.message || 'Gagal menambahkan ke daftar.', 'error');
            return;
        }

        await fetchUserCollection();
        await fetchCatalog(searchInput.value.trim());
    } catch {
        setStatus(catalogStatus, 'Gagal terhubung ke server.', 'error');
    } finally {
        buttonEl.disabled = false;
    }
}

async function removeFromCollection(mediaId, buttonEl) {
    buttonEl.disabled = true;
    buttonEl.textContent = 'Menghapus...';

    try {
        const result = await apiRequest(`/users/${activeUser.id}/collection/${mediaId}`, {
            method: 'DELETE',
            auth: true,
        });

        if (result.status === 401) {
            window.location.href = '/login.html';
            return;
        }

        if (!result.ok) {
            setStatus(collectionStatus, result.data?.message || 'Gagal menghapus dari koleksi.', 'error');
            return;
        }

        await fetchUserCollection();
        await fetchCatalog(searchInput.value.trim());
    } catch {
        setStatus(collectionStatus, 'Gagal terhubung ke server.', 'error');
    } finally {
        buttonEl.disabled = false;
    }
}

searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    fetchCatalog(searchInput.value.trim());
});

resetSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    fetchCatalog('');
});

async function initializeHome() {
    bindMobileDrawer();
    activeUser = await syncCurrentUser();
    renderNavbar(activeUser, 'home');
    await fetchUserCollection();
    await fetchCatalog();
}

initializeHome();
