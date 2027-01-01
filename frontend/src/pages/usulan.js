import { apiRequest } from '../services/api.js';
import { redirectToLogin } from '../services/storage.js';
import {
    bindMobileDrawer,
    clearFieldErrors,
    renderFieldErrors,
    renderNavbar,
    setStatus,
    syncCurrentUser,
} from '../utils/dom.js';
import { escapeHtml } from '../utils/html.js';

const form = document.querySelector('#proposal-form');
const submitButton = document.querySelector('#submit-btn');
const proposalList = document.querySelector('#proposal-list');
const formStatus = document.querySelector('#form-status');
const listStatus = document.querySelector('#list-status');

async function fetchProposals() {
    try {
        const response = await apiRequest('/media-proposals', { auth: true });

        if (!response.ok) {
            setStatus(listStatus, 'Gagal memuat usulan.', 'error');
            return;
        }

        renderProposals(response.data);
    } catch {
        setStatus(listStatus, 'Gagal terhubung ke server.', 'error');
    }
}

function renderProposals({ data, remaining_quota: remaining, max_quota: max }) {
    document.querySelector('#quota-info').textContent = `Sisa kuota: ${remaining} dari ${max}`;
    setStatus(listStatus, data.length ? '' : 'Belum ada usulan.');

    proposalList.innerHTML = data
        .map(
            (proposal) => `
                <article class="media-card">
                    <div class="media-body">
                        <h3 class="media-title">${escapeHtml(proposal.title)}</h3>
                        <p class="media-genre">${escapeHtml(proposal.media_type)}</p>
                        <p class="media-specs">${escapeHtml(proposal.reason)}</p>
                        <button type="button" class="btn-danger btn-sm" data-id="${proposal.id}">Batalkan</button>
                    </div>
                </article>`,
        )
        .join('');
}

async function submitProposal(event) {
    event.preventDefault();
    clearFieldErrors(['title', 'media_type', 'reason']);
    setStatus(formStatus, '');
    submitButton.disabled = true;

    try {
        const response = await apiRequest('/media-proposals', {
            method: 'POST',
            auth: true,
            body: Object.fromEntries(new FormData(form)),
        });

        if (!response.ok) {
            renderFieldErrors(response.data?.errors);
            setStatus(formStatus, response.data?.message || 'Gagal mengirim usulan.', 'error');
            return;
        }

        form.reset();
        setStatus(formStatus, response.data.message, 'success');
        await fetchProposals();
    } catch {
        setStatus(formStatus, 'Gagal terhubung ke server.', 'error');
    } finally {
        submitButton.disabled = false;
    }
}

async function cancelProposal(event) {
    const button = event.target.closest('[data-id]');
    if (!button) return;

    button.disabled = true;

    try {
        const response = await apiRequest(`/media-proposals/${button.dataset.id}`, {
            method: 'DELETE',
            auth: true,
        });

        if (!response.ok) {
            setStatus(listStatus, response.data?.message || 'Gagal membatalkan.', 'error');
            button.disabled = false;
            return;
        }

        await fetchProposals();
    } catch {
        setStatus(listStatus, 'Gagal terhubung ke server.', 'error');
        button.disabled = false;
    }
}

async function init() {
    const user = await syncCurrentUser();
    if (!user) return redirectToLogin('Silakan login untuk mengusulkan media.');

    renderNavbar(user, 'proposal');
    bindMobileDrawer();
    form.addEventListener('submit', submitProposal);
    proposalList.addEventListener('click', cancelProposal);
    await fetchProposals();
}

init();
