import { apiRequest } from '../services/api.js';
import { renderNavbar, setStatus, syncCurrentUser } from '../utils/dom.js';
import { escapeHtml } from '../utils/html.js';

const ALL_GENRES = 'Semua';
const TOP_LIMIT = 5;
const SEARCH_DELAY_MS = 350;

const searchInput = document.querySelector('#search-input');
const genrePills = document.querySelector('#genre-pills');
const catalogStatus = document.querySelector('#catalog-status');
const collectionStatus = document.querySelector('#collection-status');
const movieGrid = document.querySelector('#media-grid');
const rankingGrid = document.querySelector('#ranked-grid');
const latestGrid = document.querySelector('#latest-grid');
const myListGrid = document.querySelector('#collection-grid');

let currentUser = null;
let catalogMovies = [];
let savedMovieIds = new Set();
let selectedGenre = ALL_GENRES;
let latestSearchId = 0;


async function fetchCatalog(keyword = '') {
    const searchId = ++latestSearchId;
    setStatus(catalogStatus, 'Memuat katalog FlipPlay...');

    try {
        const movies = [];
        let page = 1;
        let hasNextPage = true;

        while (hasNextPage) {
            const query = new URLSearchParams({ page });
            if (keyword) query.set('search', keyword);

            const response = await apiRequest(`/media?${query}`);
            if (!response.ok) throw new Error('Gagal memuat katalog');

            movies.push(...(response.data?.data ?? []));
            hasNextPage = Boolean(response.data?.links?.next);
            page += 1;
        }

        if (searchId !== latestSearchId) return;

        catalogMovies = movies;
        renderCatalog();
        if (!keyword) renderHighlights();
    } catch {
        if (searchId !== latestSearchId) return;
        setStatus(catalogStatus, 'gagal memuat', 'error');
    }
}

async function fetchMyList() {
    if (!currentUser) {
        setStatus(collectionStatus, 'Masuk untuk melihat Daftar Saya.');
        return;
    }

    setStatus(collectionStatus, 'Memuat daftar koleksi Anda...');

    try {
        const response = await apiRequest(`/users/${currentUser.id}/collection`, { auth: true });

        if (response.status === 401) return redirectToLoginPage();

        if (!response.ok) {
            setStatus(collectionStatus, 'Gagal memuat koleksi pengguna.', 'error');
            return;
        }

        renderMyList(response.data?.data?.media ?? []);
    } catch {
        setStatus(collectionStatus, 'Gagal terhubung ke server saat memuat koleksi.', 'error');
    }
}

async function addToMyList(movieId, button) {
    button.disabled = true;
    button.textContent = 'Menyimpan...';

    try {
        const response = await apiRequest(`/users/${currentUser.id}/collection`, {
            method: 'POST',
            auth: true,
            body: { media_id: movieId },
        });

        if (response.status === 401) return redirectToLoginPage();

        if (!response.ok) {
            const message = response.data?.message || 'Gagal menambahkan ke daftar.';
            setStatus(catalogStatus, message, 'error');
            return;
        }

        await refreshAfterListChange();
    } catch {
        setStatus(catalogStatus, 'Gagal terhubung ke server.', 'error');
    } finally {
        button.disabled = false;
    }
}

async function removeFromMyList(movieId, button) {
    button.disabled = true;
    button.textContent = 'Menghapus...';

    try {
        const response = await apiRequest(`/users/${currentUser.id}/collection/${movieId}`, {
            method: 'DELETE',
            auth: true,
        });

        if (response.status === 401) return redirectToLoginPage();

        if (!response.ok) {
            const message = response.data?.message || 'Gagal menghapus dari koleksi.';
            setStatus(collectionStatus, message, 'error');
            return;
        }

        await refreshAfterListChange();
    } catch {
        setStatus(collectionStatus, 'Gagal terhubung ke server.', 'error');
    } finally {
        button.disabled = false;
    }
}

function redirectToLoginPage() {
    window.location.href = '/login.html';
}

async function refreshAfterListChange() {
    await fetchMyList();
    renderCatalog();
    renderHighlights();
}


function renderMovies(grid, movies, { isMyList = false } = {}) {
    grid.innerHTML = movies
        .map((movie) => {
            const title = escapeHtml(movie.title);
            const genre = escapeHtml(movie.genre);
            const coverUrl = escapeHtml(movie.file_url);
            const typeAndYear = escapeHtml(`${movie.type} | ${movie.release_year}`);
            const details = escapeHtml(getMovieDetails(movie));
            const isSaved = isMyList || savedMovieIds.has(movie.id);

            const cover = movie.file_url
                ? `<img class="w-full h-full object-cover" src="${coverUrl}" alt="${title}">`
                : `<span class="text-gray-500 uppercase">${escapeHtml(movie.type || 'Media')}</span>`;
            const creator = movie.creator?.name
                ? `<p class="text-xs text-gray-400">Creator: ${escapeHtml(movie.creator.name)}</p>`
                : '';
            const listButton = currentUser
                ? `<button type="button" class="${isSaved ? 'btn-danger' : 'btn-primary'} btn-sm" data-action="${isSaved ? 'remove' : 'add'}" data-id="${movie.id}">${isSaved ? 'Hapus dari Daftar' : '+ Daftar Saya'}</button>`
                : '';
            const coverLink = movie.file_url
                ? `<a class="text-xs text-gray-400 underline" href="${coverUrl}" target="_blank" rel="noopener noreferrer">Buka Cover</a>`
                : '';
            const actions =
                listButton || coverLink
                    ? `<div class="mt-auto pt-2 flex flex-wrap items-center gap-2">${listButton}${coverLink}</div>`
                    : '';

            return `
                <article class="bg-[#1a1f26] rounded-xl overflow-hidden flex flex-col border border-transparent hover:border-[#E23636] transition-all shadow-lg">
                    <div class="aspect-[2/3] w-full bg-slate-900 flex items-center justify-center overflow-hidden">${cover}</div>
                    <div class="p-4 flex flex-col gap-1 flex-grow">
                        <div class="flex justify-between text-[10px] uppercase text-gray-400">
                            <span>${typeAndYear}</span>
                            <span>Rating ${escapeHtml(movie.rating)}</span>
                        </div>
                        <h3 class="text-base font-bold text-white line-clamp-1">${title}</h3>
                        <p class="text-xs text-[#45A29E]">${genre}</p>
                        <p class="text-xs text-gray-400">${details}</p>
                        ${creator}
                        ${actions}
                    </div>
                </article>`;
        })
        .join('');
}

function getMovieDetails(movie) {
    const details =
        movie.type === 'movie'
            ? [
                  movie.director && `Sutradara: ${movie.director}`,
                  movie.duration_minutes && `${movie.duration_minutes} menit`,
              ]
            : [
                  movie.studio && `Studio: ${movie.studio}`,
                  movie.total_episodes && `${movie.total_episodes} episode`,
              ];

    return details.filter(Boolean).join(' | ');
}

function getGenres(movie) {
    return (movie.genre ?? '')
        .split(',')
        .map((genre) => genre.trim())
        .filter(Boolean);
}

function renderGenrePills() {
    const genres = [ALL_GENRES, ...new Set(catalogMovies.flatMap(getGenres))];
    if (!genres.includes(selectedGenre)) selectedGenre = ALL_GENRES;

    genrePills.innerHTML = genres
        .map((genre) => {
            const name = escapeHtml(genre);
            const style = genre === selectedGenre ? 'btn-primary' : 'btn-secondary';

            return `<button type="button" class="${style} shrink-0" data-genre="${name}">${name}</button>`;
        })
        .join('');
}

function renderCatalog() {
    renderGenrePills();

    const visibleMovies = catalogMovies.filter(
        (movie) => selectedGenre === ALL_GENRES || getGenres(movie).includes(selectedGenre),
    );

    document.querySelector('#catalog-count').textContent = `${visibleMovies.length} media`;
    setStatus(catalogStatus, visibleMovies.length ? '' : 'Tidak ada film yang ditemukan.');
    renderMovies(movieGrid, visibleMovies);
}

function renderHighlights() {
    renderHero();
    renderRanking();
    renderLatest();
}

function getTopMovies(field) {
    return [...catalogMovies].sort((first, second) => second[field] - first[field]);
}

function renderHero() {
    const [heroMovie] = getTopMovies('rating');
    if (!heroMovie) return;

    const credit = heroMovie.director || heroMovie.studio || heroMovie.genre;

    document.querySelector('#hero-title').textContent = heroMovie.title;
    document.querySelector('#hero-rating').textContent = `★ Rating ${heroMovie.rating}`;
    document.querySelector('#hero-director').textContent = credit;

    if (heroMovie.file_url) {
        const background = `url("${encodeURI(heroMovie.file_url)}")`;
        document.querySelector('#hero-bg').style.backgroundImage = background;
    }
}

function renderRanking() {
    renderMovies(rankingGrid, getTopMovies('rating').slice(0, TOP_LIMIT));
}

function renderLatest() {
    renderMovies(latestGrid, getTopMovies('release_year').slice(0, TOP_LIMIT));
}

function renderMyList(savedMovies) {
    savedMovieIds = new Set(savedMovies.map((movie) => movie.id));

    document.querySelector('#collection-count').textContent = `${savedMovies.length} media`;
    renderMovies(myListGrid, savedMovies, { isMyList: true });
    setStatus(collectionStatus, savedMovies.length ? '' : 'Daftar koleksi Anda masih kosong.');
}

function renderProposalLink() {
    if (!currentUser) return;

    ['#nav-auth', '#mobile-nav-auth'].forEach((selector) => {
        const link = `<a href="/usulan.html" class="btn-secondary">Usulan</a>`;
        document.querySelector(selector).insertAdjacentHTML('afterbegin', link);
    });
}

function renderCreatorLink() {
    if (currentUser?.role !== 'creator') return;

    ['#nav-auth', '#mobile-nav-auth'].forEach((selector) => {
        const link = `<a href="/creator.html" class="btn-secondary">Creator Studio</a>`;
        document.querySelector(selector).insertAdjacentHTML('afterbegin', link);
    });
}


function handleListButtonClick(event) {
    const button = event.target.closest('[data-action]');
    if (!button) return;

    const movieId = Number(button.dataset.id);

    if (button.dataset.action === 'add') {
        addToMyList(movieId, button);
    } else {
        removeFromMyList(movieId, button);
    }
}

function bindCatalogEvents() {
    [movieGrid, rankingGrid, latestGrid, myListGrid].forEach((grid) => {
        grid.addEventListener('click', handleListButtonClick);
    });

    genrePills.addEventListener('click', (event) => {
        const pill = event.target.closest('[data-genre]');
        if (!pill) return;

        selectedGenre = pill.dataset.genre;
        renderCatalog();
    });

    let searchTimer;

    searchInput.addEventListener('input', () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => fetchCatalog(searchInput.value.trim()), SEARCH_DELAY_MS);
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


async function init() {
    bindNavigation();
    bindCatalogEvents();

    currentUser = await syncCurrentUser();
    renderNavbar(currentUser, 'home');
    renderCreatorLink();
    renderProposalLink();

    await fetchMyList();
    await fetchCatalog();
}

init();
