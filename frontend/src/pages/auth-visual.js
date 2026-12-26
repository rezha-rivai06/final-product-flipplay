import { apiRequest } from '../services/api.js';

const POSTER_LIMIT = 9;

function bindPasswordToggle() {
    document.querySelectorAll('[data-peek]').forEach((button) => {
        const input = document.getElementById(button.dataset.peek);
        button.addEventListener('click', () => {
            const isHidden = input.type === 'password';
            input.type = isHidden ? 'text' : 'password';
            button.textContent = isHidden ? 'Sembunyikan' : 'Lihat';
        });
    });
}

function createPoster(media) {
    const image = document.createElement('img');
    image.src = media.file_url;
    image.alt = '';
    return image;
}

async function renderPosterWall() {
    try {
        const result = await apiRequest('/media');
        const posters = (result.data?.data ?? []).filter((media) => media.file_url);
        document
            .querySelector('#poster-wall')
            .replaceChildren(...posters.slice(0, POSTER_LIMIT).map(createPoster));
    } catch {}
}

bindPasswordToggle();
renderPosterWall();
