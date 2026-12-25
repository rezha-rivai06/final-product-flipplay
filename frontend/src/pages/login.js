import { apiRequest } from '../services/api.js';
import { getToken, setToken, setUser } from '../services/storage.js';
import { clearFieldErrors, renderFieldErrors, setStatus } from '../utils/dom.js';

const loginForm = document.querySelector('#login-form');
const loginStatus = document.querySelector('#login-status');
const submitBtn = document.querySelector('#login-submit');
const FIELDS = ['email', 'password'];


const flash = sessionStorage.getItem('flash');
sessionStorage.removeItem('flash');

if (flash) {
    setStatus(loginStatus, flash, 'error');
} else if (getToken()) {
    window.location.href = '/index.html';
}

loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFieldErrors(FIELDS);
    setStatus(loginStatus, 'Memproses login...');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Memproses...';

    const formData = new FormData(event.target);

    try {
        const result = await apiRequest('/auth/login', {
            method: 'POST',
            body: {
                email: formData.get('email'),
                password: formData.get('password'),
            },
        });

        if (result.status === 422) {
            setStatus(loginStatus, '');
            renderFieldErrors(result.data?.errors);
            return;
        }

        if (result.status === 401) {
            setStatus(loginStatus, result.data?.message || 'Email atau password salah.', 'error');
            return;
        }

        if (!result.ok || !result.data?.token) {
            setStatus(loginStatus, 'Terjadi kesalahan pada server saat login.', 'error');
            return;
        }

        setToken(result.data.token);
        setUser(result.data.user);
        setStatus(loginStatus, 'Login berhasil. Mengalihkan...', 'success');
        window.location.href = '/index.html';
    } catch {
        setStatus(loginStatus, 'Gagal terhubung ke server API.', 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Masuk';
    }
});
