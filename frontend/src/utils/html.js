const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Wajib dipakai untuk semua teks dari database sebelum masuk template literal. */
export function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ENTITIES[char]);
}
