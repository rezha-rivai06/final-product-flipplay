import { API_BASE_URL } from '../config/env.js';
import { clearSession, getToken, redirectToLogin } from './storage.js';

export async function apiRequest(path, options = {}) {
    const {
        method = 'GET',
        body = null,
        auth = false,
        handleUnauthorized = true,
    } = options;

    const headers = {
        Accept: 'application/json',
    };

    if (auth) {
        const token = getToken();
        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }
    }

    let requestBody = body;
    if (body && !(body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
        requestBody = JSON.stringify(body);
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
        method,
        headers,
        body: requestBody,
    });

    let data = null;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
        data = await response.json();
    }

    if (response.status === 401 && auth && handleUnauthorized) {
        clearSession();
        redirectToLogin('Sesi berakhir, silakan login kembali.');
    }

    return {
        ok: response.ok,
        status: response.status,
        data,
    };
}
