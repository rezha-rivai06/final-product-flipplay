import { apiRequest } from '../services/api.js';
import { getToken } from '../services/storage.js';
import { clearFieldErrors, renderFieldErrors, setStatus } from '../utils/dom.js';

const registerForm = document.querySelector('#register-form');
const registerStatus = document.querySelector('#register-status');
const submitBtn = document.querySelector('#register-submit');
const FIELDS = ['name', 'email', 'password'];

if (getToken()) {
    window.location.href = '/index.html';
}

registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFieldErrors(FIELDS);
    setStatus(registerStatus, 'Mendaftarkan akun...');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Mendaftar...';

    const formData = new FormData(event.target);

    try {
        const result = await apiRequest('/auth/register', {
            method: 'POST',
            body: {
                name: formData.get('name'),
                email: formData.get('email'),
                password: formData.get('password'),
            },
        });

        if (result.status === 422) {
            setStatus(registerStatus, '');
            renderFieldErrors(result.data?.errors);
            return;
        }

        if (!result.ok) {
            setStatus(registerStatus, result.data?.message || 'Registrasi gagal.', 'error');
            return;
        }

        event.target.reset();
        setStatus(
            registerStatus,
            'Registrasi berhasil sebagai user. Mengalihkan ke halaman login...',
            'success',
        );
        setTimeout(() => {
            window.location.href = '/login.html';
        }, 900);
    } catch {
        setStatus(registerStatus, 'Gagal terhubung ke server', 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Daftar Sekarang';
    }
});
