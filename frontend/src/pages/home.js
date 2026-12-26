import { apiRequest } from '../services/api.js';
import { renderNavbar, setStatus, syncCurrentUser } from '../utils/dom.js';

const searchInput = document.querySelector('#search-input');
const catalogStatus = document.querySelector('#catalog-status');
const catalogCount = document.querySelector('#catalog-count');
const mediaGrid = document.querySelector('#media-grid');

const collectionStatus = document.querySelector('#collection-status');
const collectionCount = document.querySelector('#collection-count');
const collectionGrid = document.querySelector('#collection-grid');

let activeUser = null;
let collectionIds = new Set();
let catalog = [];
let activeGenre = 'Semua';
let requestNo = 0;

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
    card.className =
        'bg-[#1a1f26] rounded-xl overflow-hidden flex flex-col border border-transparent hover:border-[#E23636] transition-all shadow-lg';

    const coverWrap = document.createElement('div');
    coverWrap.className =
        'aspect-[2/3] w-full bg-slate-900 flex items-center justify-center overflow-hidden';

    if (media.file_url) {
        const img = document.createElement('img');
        img.className = 'w-full h-full object-cover';
        img.src = media.file_url;
        img.alt = media.title;
        coverWrap.appendChild(img);
    } else {
        const placeholder = document.createElement('span');
        placeholder.className = 'text-gray-500 uppercase';
        placeholder.textContent = media.type || 'Media';
        coverWrap.appendChild(placeholder);
    }

    const body = document.createElement('div');
    body.className = 'p-4 flex flex-col gap-1 flex-grow';

    const eyebrow = document.createElement('div');
    eyebrow.className = 'flex justify-between text-[10px] uppercase text-gray-400';

    const typeLabel = document.createElement('span');
    typeLabel.textContent = `${media.type} | ${media.release_year}`;

    const ratingLabel = document.createElement('span');
    ratingLabel.textContent = `Rating ${media.rating}`;

    eyebrow.append(typeLabel, ratingLabel);

    const titleEl = document.createElement('h3');
    titleEl.className = 'text-base font-bold text-white line-clamp-1';
    titleEl.textContent = media.title;

    const genreEl = document.createElement('p');
    genreEl.className = 'text-xs text-[#45A29E]';
    genreEl.textContent = media.genre;

    const specsEl = document.createElement('p');
    specsEl.className = 'text-xs text-gray-400';
    specsEl.textContent = formatMediaSpecs(media);

    body.append(eyebrow, titleEl, genreEl, specsEl);

    if (media.creator?.name) {
        const creatorEl = document.createElement('p');
        creatorEl.className = 'text-xs text-gray-400';
        creatorEl.textContent = `Creator: ${media.creator.name}`;
        body.appendChild(creatorEl);
    }

    const actions = document.createElement('div');
    actions.className = 'mt-auto pt-2 flex flex-wrap items-center gap-2';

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
        fileLink.className = 'text-xs text-gray-400 underline';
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

function fill(selector, items) {
    document.querySelector(selector).replaceChildren(...items.map((item) => createMediaCard(item)));
}

function genresOf(item) {
    return (item.genre ?? '')
        .split(',')
        .map((genre) => genre.trim())
        .filter(Boolean);
}

function renderCatalog() {
    const genres = ['Semua', ...new Set(catalog.flatMap(genresOf))];
    if (!genres.includes(activeGenre)) activeGenre = 'Semua';
    document.querySelector('#genre-pills').replaceChildren(
        ...genres.map((genre) => {
            const pill = document.createElement('button');
            pill.type = 'button';
            pill.textContent = genre;
            pill.className =
                genre === activeGenre ? 'btn-primary shrink-0' : 'btn-secondary shrink-0';
            pill.addEventListener('click', () => {
                activeGenre = genre;
                renderCatalog();
            });
            return pill;
        }),
    );

    const items = catalog.filter(
        (item) => activeGenre === 'Semua' || genresOf(item).includes(activeGenre),
    );
    catalogCount.textContent = `${items.length} media`;
    setStatus(catalogStatus, items.length ? '' : 'Tidak ada film yang ditemukan.');
    fill('#media-grid', items);
}

function renderHighlights() {
    const ranked = [...catalog].sort((a, b) => b.rating - a.rating);
    fill('#ranked-grid', ranked.slice(0, 5));
    fill('#latest-grid', [...catalog].sort((a, b) => b.release_year - a.release_year).slice(0, 5));

    const top = ranked[0];
    if (!top) return;
    document.querySelector('#hero-title').textContent = top.title;
    document.querySelector('#hero-rating').textContent = `★ Rating ${top.rating}`;
    document.querySelector('#hero-director').textContent = top.director || top.studio || top.genre;
    if (top.file_url)
        document.querySelector('#hero-bg').style.backgroundImage =
            `url("${encodeURI(top.file_url)}")`;
}

async function fetchCatalog(keyword = '') {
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

async function fetchUserCollection() {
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
            setStatus(
                catalogStatus,
                result.data?.message || 'Gagal menambahkan ke daftar.',
                'error',
            );
            return;
        }

        await fetchUserCollection();
        renderCatalog();
        renderHighlights();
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
            setStatus(
                collectionStatus,
                result.data?.message || 'Gagal menghapus dari koleksi.',
                'error',
            );
            return;
        }

        await fetchUserCollection();
        renderCatalog();
        renderHighlights();
    } catch {
        setStatus(collectionStatus, 'Gagal terhubung ke server.', 'error');
    } finally {
        buttonEl.disabled = false;
    }
}

let searchTimer;
searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => fetchCatalog(searchInput.value.trim()), 350);
});

function bindUi() {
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

async function initializeHome() {
    bindUi();
    activeUser = await syncCurrentUser();
    renderNavbar(activeUser, 'home');
    addCreatorLink();
    await fetchUserCollection();
    await fetchCatalog();
}

initializeHome();
