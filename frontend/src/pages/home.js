import { mediaCard } from '../components/mediaCard.js';
import { apiRequest } from '../services/api.js';
import { renderNavbar, setStatus, syncCurrentUser } from '../utils/dom.js';
import { escapeHtml } from '../utils/html.js';

const searchInput = document.querySelector('#search-input');
const catalogStatus = document.querySelector('#catalog-status');
const catalogCount = document.querySelector('#catalog-count');
const genrePills = document.querySelector('#genre-pills');

const collectionStatus = document.querySelector('#collection-status');
const collectionCount = document.querySelector('#collection-count');

let activeUser = null;
let collectionIds = new Set();
let catalog = [];
let activeGenre = 'Semua';
let requestNo = 0;

// ---------- Render ----------

function renderCards(selector, items, isCollection = false) {
    document.querySelector(selector).innerHTML = items
        .map((media) =>
            mediaCard(media, {
                isLoggedIn: Boolean(activeUser),
                isSaved: isCollection || collectionIds.has(media.id),
            }),
        )
        .join('');
}

function genresOf(media) {
    return (media.genre ?? '')
        .split(',')
        .map((genre) => genre.trim())
        .filter(Boolean);
}

function renderGenrePills() {
    const genres = ['Semua', ...new Set(catalog.flatMap(genresOf))];
    if (!genres.includes(activeGenre)) activeGenre = 'Semua';

    genrePills.innerHTML = genres
        .map((genre) => {
            const style = genre === activeGenre ? 'btn-primary' : 'btn-secondary';
            return `<button type="button" class="${style} shrink-0" data-genre="${escapeHtml(genre)}">${escapeHtml(genre)}</button>`;
        })
        .join('');
}

function renderCatalog() {
    renderGenrePills();

    const items = catalog.filter(
        (media) => activeGenre === 'Semua' || genresOf(media).includes(activeGenre),
    );
    catalogCount.textContent = `${items.length} media`;
    setStatus(catalogStatus, items.length ? '' : 'Tidak ada film yang ditemukan.');
    renderCards('#media-grid', items);
}

function renderHero(media) {
    if (!media) return;

    document.querySelector('#hero-title').textContent = media.title;
    document.querySelector('#hero-rating').textContent = `★ Rating ${media.rating}`;
    document.querySelector('#hero-director').textContent =
        media.director || media.studio || media.genre;

    if (media.file_url) {
        document.querySelector('#hero-bg').style.backgroundImage =
            `url("${encodeURI(media.file_url)}")`;
    }
}

/** Hero, ranking, dan rilis terbaru memakai data katalog yang sama (tanpa fetch ulang). */
function renderHighlights() {
    const ranked = [...catalog].sort((a, b) => b.rating - a.rating);
    const latest = [...catalog].sort((a, b) => b.release_year - a.release_year);

    renderHero(ranked[0]);
    renderCards('#ranked-grid', ranked.slice(0, 5));
    renderCards('#latest-grid', latest.slice(0, 5));
}

// ---------- Fetch ----------

async function loadCatalog(keyword = '') {
    const current = ++requestNo;
    setStatus(catalogStatus, 'Memuat katalog FlipPlay...');

    try {
        const items = [];
        let page = 1;
        let hasNext = true;

        while (hasNext) {
            const query = new URLSearchParams({ page });
            if (keyword) query.set('search', keyword);
            const result = await apiRequest(`/media?${query}`);
            if (!result.ok) throw new Error('Gagal memuat katalog');
            items.push(...(result.data?.data ?? []));
            hasNext = Boolean(result.data?.links?.next);
            page += 1;
        }

        if (current !== requestNo) return;
        catalog = items;
        renderCatalog();
        if (!keyword) renderHighlights();
    } catch {
        if (current !== requestNo) return;
        setStatus(catalogStatus, 'gagal memuat', 'error');
    }
}

async function loadCollection() {
    if (!activeUser) {
        setStatus(collectionStatus, 'Masuk untuk melihat Daftar Saya.');
        return;
    }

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

        const items = result.data?.data?.media ?? [];
        collectionIds = new Set(items.map((media) => media.id));
        collectionCount.textContent = `${items.length} media`;
        renderCards('#collection-grid', items, true);
        setStatus(collectionStatus, items.length ? '' : 'Daftar koleksi Anda masih kosong.');
    } catch {
        setStatus(collectionStatus, 'Gagal terhubung ke server saat memuat koleksi.', 'error');
    }
}

async function updateCollection({ button, path, options, statusElement, failMessage }) {
    button.disabled = true;

    try {
        const result = await apiRequest(path, { ...options, auth: true });

        if (result.status === 401) {
            window.location.href = '/login.html';
            return;
        }

        if (!result.ok) {
            setStatus(statusElement, result.data?.message || failMessage, 'error');
            return;
        }

        await loadCollection();
        renderCatalog();
        renderHighlights();
    } catch {
        setStatus(statusElement, 'Gagal terhubung ke server.', 'error');
    } finally {
        button.disabled = false;
    }
}

function addToCollection(mediaId, button) {
    button.textContent = 'Menyimpan...';

    return updateCollection({
        button,
        path: `/users/${activeUser.id}/collection`,
        options: { method: 'POST', body: { media_id: mediaId } },
        statusElement: catalogStatus,
        failMessage: 'Gagal menambahkan ke daftar.',
    });
}

function removeFromCollection(mediaId, button) {
    button.textContent = 'Menghapus...';

    return updateCollection({
        button,
        path: `/users/${activeUser.id}/collection/${mediaId}`,
        options: { method: 'DELETE' },
        statusElement: collectionStatus,
        failMessage: 'Gagal menghapus dari koleksi.',
    });
}

// ---------- Event ----------

function handleCardClick(event) {
    const button = event.target.closest('[data-action]');
    if (!button) return;

    const change = button.dataset.action === 'add' ? addToCollection : removeFromCollection;
    change(Number(button.dataset.id), button);
}

function bindCatalogEvents() {
    ['#media-grid', '#ranked-grid', '#latest-grid', '#collection-grid'].forEach((selector) => {
        document.querySelector(selector).addEventListener('click', handleCardClick);
    });

    genrePills.addEventListener('click', (event) => {
        const pill = event.target.closest('[data-genre]');
        if (!pill) return;

        activeGenre = pill.dataset.genre;
        renderCatalog();
    });

    let searchTimer;
    searchInput.addEventListener('input', () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => loadCatalog(searchInput.value.trim()), 350);
    });
}

function bindNavigation() {
    const drawer = document.querySelector('#mobile-menu');
    const toggle = (open) => drawer.classList.toggle('-translate-x-full', !open);
    document.querySelector('#hamburger-btn').addEventListener('click', () => toggle(true));
    document.querySelector('#close-menu-btn').addEventListener('click', () => toggle(false));
    drawer
        .querySelectorAll('a')
        .forEach((link) => link.addEventListener('click', () => toggle(false)));

    const indicator = document.querySelector('#nav-indicator');
    const links = document.querySelectorAll('.desktop-nav-link');
    const move = (link) => {
        indicator.style.left = `${link.parentElement.offsetLeft}px`;
        indicator.style.width = `${link.offsetWidth}px`;
    };
    links.forEach((link) => link.addEventListener('click', () => move(link)));
    if (links[0]) move(links[0]);

    const goTo = (id) => document.querySelector(id).scrollIntoView();
    document
        .querySelector('.btn-watch-now')
        .addEventListener('click', () => goTo('#movies-section'));
    document
        .querySelector('.btn-trailer')
        .addEventListener('click', () => goTo('#originals-section'));
}

function addCreatorLink() {
    if (activeUser?.role !== 'creator') return;
    ['#nav-auth', '#mobile-nav-auth'].forEach((selector) => {
        const link = document.createElement('a');
        link.href = '/creator.html';
        link.className = 'btn-secondary';
        link.textContent = 'Creator Studio';
        document.querySelector(selector).prepend(link);
    });
}

async function init() {
    bindNavigation();
    bindCatalogEvents();
    activeUser = await syncCurrentUser();
    renderNavbar(activeUser, 'home');
    addCreatorLink();
    await loadCollection();
    await loadCatalog();
}

init();
