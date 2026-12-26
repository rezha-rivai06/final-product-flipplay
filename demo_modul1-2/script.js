import { animeSchema } from './schema.js';

const hamburgerBtn = document.getElementById('hamburger-btn');
const mobileMenu = document.getElementById('mobile-menu');
const closeMenuBtn = document.getElementById('close-menu-btn');
const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');
const desktopNavLinks = document.querySelectorAll('.desktop-nav-link');
const navIndicator = document.getElementById('nav-indicator');

function smoothScrollTo(targetSelector) {
    if (!targetSelector || targetSelector === '#') return;
    const targetElement = document.querySelector(targetSelector);
    if (!targetElement) return;

    targetElement.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });
}

if (hamburgerBtn && mobileMenu && closeMenuBtn) {
    hamburgerBtn.addEventListener('click', () => {
        mobileMenu.classList.remove('-translate-x-full');
        document.body.style.overflow = 'hidden';
    });

    closeMenuBtn.addEventListener('click', () => {
        mobileMenu.classList.add('-translate-x-full');
        document.body.style.overflow = '';
    });

    mobileNavLinks.forEach((link) => {
        link.addEventListener('click', (e) => {
            const targetHref = link.getAttribute('href');
            mobileMenu.classList.add('-translate-x-full');
            document.body.style.overflow = '';

            if (targetHref && targetHref.startsWith('#')) {
                e.preventDefault();
                setTimeout(() => {
                    smoothScrollTo(targetHref);
                }, 100);
            }

            mobileNavLinks.forEach((mobileLink) => {
                mobileLink.classList.remove('text-white', 'border-l-4', 'border-[#E23636]');
                mobileLink.classList.add('text-gray-300');
            });
            link.classList.remove('text-gray-300');
            link.classList.add('text-white', 'border-l-4', 'border-[#E23636]');
        });
    });
}

function updateIndicator(activeLink) {
    if (!activeLink || !navIndicator) return;
    const navMenu = activeLink.closest('.nav-menu');
    if (!navMenu) return;

    const menuRect = navMenu.getBoundingClientRect();
    const linkRect = activeLink.getBoundingClientRect();
    const leftOffset = linkRect.left - menuRect.left;

    navIndicator.style.left = `${leftOffset}px`;
    navIndicator.style.width = `${linkRect.width}px`;
}

if (desktopNavLinks.length > 0 && navIndicator) {
    const initialActive = document.querySelector('.desktop-nav-link.text-white') || desktopNavLinks[0];
    updateIndicator(initialActive);

    let isClickScrolling = false;
    let scrollDebounceTimer;

    desktopNavLinks.forEach((link) => {
        link.addEventListener('click', (e) => {
            const targetHref = link.getAttribute('href');
            if (targetHref && targetHref.startsWith('#')) {
                e.preventDefault();
                isClickScrolling = true;
                clearTimeout(scrollDebounceTimer);
                scrollDebounceTimer = setTimeout(() => {
                    isClickScrolling = false;
                }, 900);

                smoothScrollTo(targetHref);
            }

            desktopNavLinks.forEach((l) => {
                l.classList.remove('text-white');
                l.classList.add('text-gray-400');
            });
            link.classList.remove('text-gray-400');
            link.classList.add('text-white');

            updateIndicator(link);
        });
    });

    window.addEventListener('resize', () => {
        const currentActive = document.querySelector('.desktop-nav-link.text-white');
        if (currentActive) updateIndicator(currentActive);
    });

    const trackedSections = document.querySelectorAll('section[id]');
    window.addEventListener('scroll', () => {
        if (isClickScrolling) return;

        let currentSectionId = '';
        trackedSections.forEach((section) => {
            const sectionTop = section.offsetTop - 140;
            const sectionHeight = section.offsetHeight;
            if (window.scrollY >= sectionTop && window.scrollY < sectionTop + sectionHeight) {
                currentSectionId = section.getAttribute('id');
            }
        });

        if (currentSectionId) {
            desktopNavLinks.forEach((link) => {
                if (link.getAttribute('href') === `#${currentSectionId}`) {
                    desktopNavLinks.forEach((l) => {
                        l.classList.remove('text-white');
                        l.classList.add('text-gray-400');
                    });
                    link.classList.remove('text-gray-400');
                    link.classList.add('text-white');

                    updateIndicator(link);
                }
            });
        }
    }, { passive: true });
}

const searchInput = document.getElementById('searchInput');
const noResultsMessage = document.getElementById('noResultsMessage');
const apiErrorMessage = document.getElementById('apiErrorMessage');
const skeletonContainer = document.getElementById('skeletonContainer');
const movieCards = document.querySelectorAll('#movies-section .movie-card');

function filterMoviesByKeyword(keyword) {
    const input = keyword.toLowerCase().trim();
    let matchCount = 0;
    const cards = document.querySelectorAll('#movies-section .movie-card');

    cards.forEach((card) => {
        const titleElement = card.querySelector('.movie-title');
        const titleText = (titleElement ? titleElement.textContent : '').toLowerCase();

        const isMatch = titleText.includes(input);

        if (isMatch) {
            card.classList.remove('hidden');
            matchCount++;
        } else {
            card.classList.add('hidden');
        }
    });

    if (noResultsMessage) {
        if (matchCount === 0) {
            noResultsMessage.classList.remove('hidden');
            noResultsMessage.classList.add('flex');
        } else {
            noResultsMessage.classList.remove('flex');
            noResultsMessage.classList.add('hidden');
        }
    }
}

if (searchInput) {
    searchInput.addEventListener('input', () => {
        const pillAktifSekarang = document.querySelector('.category-pill-active')?.dataset.category || 'all';
        const keyword = searchInput.value.toLowerCase().trim();
        const filter = movieDataList.filter((item) => item.name.toLowerCase().includes(keyword));

        renderCard(filter);

        if (keyword !== '' && filter.length > 0) {
            const daftarKategori = ['action', 'sci-fi', 'thriller', 'horror', 'crime', 'award'];
            const kategoriCocok = daftarKategori.find((kategori) =>
                filter.every((item) => filterKategori(kategori).some((m) => m.id === item.id))
            );
            const pillTarget = kategoriCocok ?? 'all';

            if (pillTarget !== pillAktifSekarang) {
                kategoriPill.forEach((pill) => {
                    pill.classList.remove(
                        'category-pill-active',
                        'border-[#E23636]/80',
                        'bg-[#E23636]/10',
                        'text-white',
                        'shadow-[0_0_15px_rgba(226,54,54,0.15)]',
                        'font-bold'
                    );
                    pill.classList.add('border-slate-700', 'bg-[#1a1f26]', 'text-gray-300', 'font-medium');
                    const dot = pill.querySelector('.category-pill-dot');
                    if (dot) dot.classList.add('hidden');
                });

                const pillTargetEl = document.querySelector(`.category-pill[data-category="${pillTarget}"]`);
                if (pillTargetEl) {
                    pillTargetEl.classList.remove('border-slate-700', 'bg-[#1a1f26]', 'text-gray-300', 'font-medium');
                    pillTargetEl.classList.add(
                        'category-pill-active',
                        'border-[#E23636]/80',
                        'bg-[#E23636]/10',
                        'text-white',
                        'shadow-[0_0_15px_rgba(226,54,54,0.15)]',
                        'font-bold'
                    );
                    const activeDot = pillTargetEl.querySelector('.category-pill-dot');
                    if (activeDot) activeDot.classList.remove('hidden');
                }
            }
        }

        if (noResultsMessage) {
            if (filter.length === 0) {
                noResultsMessage.classList.remove('hidden');
                noResultsMessage.classList.add('flex');
            } else {
                noResultsMessage.classList.remove('flex');
                noResultsMessage.classList.add('hidden');
            }
        }
    });
}


const API = 'https://api.tvmaze.com/shows';
let movieDataList = [];

function renderCard(items) {
    const container = document.getElementById('vibeGridContainer');
    if (!container) return;
    container.innerHTML = '';

    items.forEach((item) => {
        const movie = animeSchema(item);

        const cardHTML = `
            <div class="ranked-movie-card movie-card bg-[#1a1f26] rounded-xl overflow-hidden flex flex-col group cursor-pointer border border-transparent hover:border-[#E23636] transition-all duration-300 shadow-lg hover:shadow-[0_0_25px_rgba(226,54,54,0.15)]">
                <div class="ranked-poster-wrap relative aspect-[2/3] w-full overflow-hidden bg-slate-900">
                    <img src="${movie.poster}" alt="${movie.title}" class="poster-image w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy">
                    <div class="absolute top-3 left-3 px-2 py-0.5 bg-[#0B0C10]/80 backdrop-blur-sm border border-[#45A29E]/50 rounded text-[10px] font-bold text-[#45A29E] tracking-wider uppercase z-10">★ ${movie.score}</div>
                    <div class="format-badge absolute top-3 right-3 px-2 py-0.5 bg-[#0B0C10]/80 backdrop-blur-sm border border-[#45A29E]/50 rounded text-[10px] font-bold text-[#45A29E] tracking-wider uppercase z-10">${movie.type}</div>
                    <div class="poster-overlay absolute inset-0 bg-gradient-to-t from-[#1a1f26] via-transparent to-transparent opacity-60"></div>
                </div>
                <div class="ranked-card-info p-4 flex flex-col flex-grow justify-between">
                    <div class="movie-meta-wrap">
                        <h3 class="movie-card-title movie-title text-base font-bold text-white mb-1 group-hover:text-red-400 transition-colors line-clamp-1" title="${movie.title}">${movie.title}</h3>
                        <p class="movie-card-genre text-xs text-[#45A29E] font-medium tracking-wide line-clamp-1">${movie.genreText}</p>
                    </div>
                </div>
            </div>
        `;

        container.insertAdjacentHTML('beforeend', cardHTML);
    });
}

async function animeMovie() {
    try {
        if (apiErrorMessage) {
            apiErrorMessage.classList.add('hidden');
            apiErrorMessage.classList.remove('flex');
        }

        if (skeletonContainer) {
            skeletonContainer.classList.remove('hidden');
        }

        const response = await fetch(
            API, 
            { 
                method: 'GET' 

            });

        if (!response.ok) {
            throw new Error(`Error: ${response.status}`);
        }

        const result = await response.json();
        movieDataList = Array.isArray(result) ? result.slice(0, 20) : (result.data || []).slice(0, 20);

        if (skeletonContainer) {
            skeletonContainer.classList.add('hidden');
        }

        renderCard(movieDataList);
    } catch (error) {
        console.error("Gagal mengambil data :", error.message);

        if (skeletonContainer) {
            skeletonContainer.classList.add('hidden');
        }

        if (apiErrorMessage) {
            apiErrorMessage.classList.remove('hidden');
            apiErrorMessage.classList.add('flex');
        }
    }
}

animeMovie();

const kategoriPill = document.querySelectorAll('.category-pill');

function filterKategori(kategori) {
    if (kategori === 'all') return movieDataList;

    return movieDataList.filter((item) => {
        const genres = item.genres || [];
        const score = item.rating?.average || 0;

        switch (kategori) {
            case 'action':
                return genres.includes('Action') || genres.includes('Adventure');
            case 'sci-fi':
                return genres.includes('Science-Fiction');
            case 'thriller':
                return genres.includes('Thriller') || genres.includes('Mystery');
            case 'horror':
                return genres.includes('Horror') || genres.includes('Supernatural') || genres.includes('Fantasy');
            case 'crime':
                return genres.includes('Crime');
            case 'award':
                return score >= 8.0;
            default:
                return true;
        }
    });
}

kategoriPill.forEach((pill) => {
    pill.addEventListener('click', () => {
        kategoriPill.forEach((p) => {
            p.classList.remove(
                'category-pill-active',
                'border-[#E23636]/80',
                'bg-[#E23636]/10',
                'text-white',
                'shadow-[0_0_15px_rgba(226,54,54,0.15)]',
                'font-bold'
            );
            p.classList.add('border-slate-700', 'bg-[#1a1f26]', 'text-gray-300', 'font-medium');
            const dot = p.querySelector('.category-pill-dot');
            if (dot) dot.classList.add('hidden');
        });

        pill.classList.remove('border-slate-700', 'bg-[#1a1f26]', 'text-gray-300', 'font-medium');
        pill.classList.add(
            'category-pill-active',
            'border-[#E23636]/80',
            'bg-[#E23636]/10',
            'text-white',
            'shadow-[0_0_15px_rgba(226,54,54,0.15)]',
            'font-bold'
        );
        const aktifdot = pill.querySelector('.category-pill-dot');
        if (aktifdot) aktifdot.classList.remove('hidden');

        const kategoriDipilih = pill.dataset.category;
        const filteredMovies = filterKategori(kategoriDipilih);
        renderCard(filteredMovies);

        if (searchInput) searchInput.value = '';
        if (noResultsMessage) {
            noResultsMessage.classList.add('hidden');
            noResultsMessage.classList.remove('flex');
        }
    });
});

