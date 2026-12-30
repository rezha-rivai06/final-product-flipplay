import { escapeHtml } from '../utils/html.js';

function formatMediaSpecs(media) {
    const isMovie = media.type === 'movie';
    const person = isMovie
        ? media.director && `Sutradara: ${media.director}`
        : media.studio && `Studio: ${media.studio}`;
    const length = isMovie
        ? media.duration_minutes && `${media.duration_minutes} menit`
        : media.total_episodes && `${media.total_episodes} episode`;

    return [person, length].filter(Boolean).join(' | ');
}

function coverLink(media, label, className) {
    if (!media.file_url) return '';

    return `<a class="${className}" href="${escapeHtml(media.file_url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
}

function collectionButton(media, isSaved) {
    const action = isSaved ? 'remove' : 'add';
    const style = isSaved ? 'btn-danger' : 'btn-primary';
    const label = isSaved ? 'Hapus dari Daftar' : '+ Daftar Saya';

    return `<button type="button" class="${style} btn-sm" data-action="${action}" data-id="${media.id}">${label}</button>`;
}

export function mediaCard(media, { isLoggedIn, isSaved }) {
    const cover = media.file_url
        ? `<img class="w-full h-full object-cover" src="${escapeHtml(media.file_url)}" alt="${escapeHtml(media.title)}">`
        : `<span class="text-gray-500 uppercase">${escapeHtml(media.type || 'Media')}</span>`;
    const creator = media.creator?.name
        ? `<p class="text-xs text-gray-400">Creator: ${escapeHtml(media.creator.name)}</p>`
        : '';
    const actions =
        (isLoggedIn ? collectionButton(media, isSaved) : '') +
        coverLink(media, 'Buka Cover', 'text-xs text-gray-400 underline');

    return `
        <article class="bg-[#1a1f26] rounded-xl overflow-hidden flex flex-col border border-transparent hover:border-[#E23636] transition-all shadow-lg">
            <div class="aspect-[2/3] w-full bg-slate-900 flex items-center justify-center overflow-hidden">${cover}</div>
            <div class="p-4 flex flex-col gap-1 flex-grow">
                <div class="flex justify-between text-[10px] uppercase text-gray-400">
                    <span>${escapeHtml(`${media.type} | ${media.release_year}`)}</span>
                    <span>Rating ${escapeHtml(media.rating)}</span>
                </div>
                <h3 class="text-base font-bold text-white line-clamp-1">${escapeHtml(media.title)}</h3>
                <p class="text-xs text-[#45A29E]">${escapeHtml(media.genre)}</p>
                <p class="text-xs text-gray-400">${escapeHtml(formatMediaSpecs(media))}</p>
                ${creator}
                ${actions ? `<div class="mt-auto pt-2 flex flex-wrap items-center gap-2">${actions}</div>` : ''}
            </div>
        </article>`;
}

export function studioCard(media) {
    const cover = media.file_url
        ? `<img class="media-cover" src="${escapeHtml(media.file_url)}" alt="${escapeHtml(media.title)}">`
        : '<span class="media-cover-placeholder">Tanpa Cover</span>';

    return `
        <article class="media-card">
            <div class="media-cover-wrap">${cover}</div>
            <div class="media-body">
                <div class="media-eyebrow">
                    <span>${escapeHtml(`${media.type} | ${media.release_year}`)}</span>
                    <span>Rating ${escapeHtml(media.rating)}</span>
                </div>
                <h3 class="media-title">${escapeHtml(media.title)}</h3>
                <p class="media-genre">${escapeHtml(media.genre)}</p>
                <div class="media-actions">
                    <button type="button" class="btn-secondary btn-sm" data-action="edit" data-id="${media.id}">Edit</button>
                    <button type="button" class="btn-danger btn-sm" data-action="delete" data-id="${media.id}">Hapus</button>
                    ${coverLink(media, 'Lihat URL', 'media-url-link')}
                </div>
            </div>
        </article>`;
}
