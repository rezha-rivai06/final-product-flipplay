import { apiRequest } from '../services/api.js';
import { clearSession, getToken, getUser, setUser } from '../services/storage.js';

export function setStatus(element, message, type = '') {
    if (!element) return;
    element.textContent = message;
    element.className = type ? `status-box is-${type}` : 'status-box';
}

export function clearFieldErrors(fields) {
    fields.forEach((field) => {
        const input = document.querySelector(`#${field}`);
        const errorEl = document.querySelector(`#error-${field}`);

        if (input) input.classList.remove('is-invalid');
        if (errorEl) errorEl.textContent = '';
    });
}

export function renderFieldErrors(errors = {}) {
    Object.entries(errors).forEach(([field, messages]) => {
        const input = document.querySelector(`#${field}`);
        const errorEl = document.querySelector(`#error-${field}`);

        if (input) input.classList.add('is-invalid');
        if (errorEl && Array.isArray(messages) && messages.length > 0) {
            errorEl.textContent = messages[0];
        }
    });
}

export async function syncCurrentUser() {
    if (!getToken()) {
        clearSession();
        return null;
    }

    try {
        const result = await apiRequest('/auth/me', { auth: true });
        if (!result.ok || !result.data?.user) {
            clearSession();
            return null;
        }

        setUser(result.data.user);
        return result.data.user;
    } catch {
        return getUser();
    }
}

export async function performLogout(triggerBtn = null) {
    if (triggerBtn) {
        triggerBtn.disabled = true;
        triggerBtn.textContent = 'Keluar...';
    }

    try {
        if (getToken()) {
            await apiRequest('/auth/logout', {
                method: 'POST',
                auth: true,
                handleUnauthorized: false,
            });
        }
    } catch {
    } finally {
        clearSession();
        window.location.href = '/login.html';
    }
}

export function renderNavbar(user, activePage = 'home') {
    const desktopLinks = document.querySelector('#nav-links');
    const mobileLinks = document.querySelector('#mobile-nav-links');
    const authContainer = document.querySelector('#nav-auth');
    const mobileAuthContainer = document.querySelector('#mobile-nav-auth');

    const navItems = [{ key: 'home', label: 'Beranda', href: '/index.html' }];

    if (user) {
        navItems.push({
            key: 'collection',
            label: 'Daftar Saya',
            href: '/index.html#collection-section',
        });
    }

    if (user) {
        navItems.push({ key: 'proposal', label: 'Usulan', href: '/usulan.html' });
    }

    if (user?.role === 'creator') {
        navItems.push({ key: 'creator', label: 'Creator Studio', href: '/creator.html' });
    }

    const populateLinks = (container, isMobile) => {
        if (!container) return;
        container.replaceChildren();

        navItems.forEach((item) => {
            const li = document.createElement('li');
            const a = document.createElement('a');
            a.href = item.href;
            a.textContent = item.label;
            a.className = isMobile ? 'mobile-nav-link' : 'nav-link';

            if (item.key === activePage) {
                a.classList.add('is-active');
            }

            li.appendChild(a);
            container.appendChild(li);
        });
    };

    populateLinks(desktopLinks, false);
    populateLinks(mobileLinks, true);

    const populateAuth = (container) => {
        if (!container) return;
        container.replaceChildren();

        if (!user) {
            const loginLink = document.createElement('a');
            loginLink.href = '/login.html';
            loginLink.className = 'btn-secondary btn-sm';
            loginLink.textContent = 'Masuk';

            const registerLink = document.createElement('a');
            registerLink.href = '/register.html';
            registerLink.className = 'btn-primary btn-sm';
            registerLink.textContent = 'Daftar';

            container.append(loginLink, registerLink);
            return;
        }

        const identity = document.createElement('span');
        identity.className = 'user-identity';
        identity.textContent = `${user.name} (${user.role})`;

        const logoutBtn = document.createElement('button');
        logoutBtn.type = 'button';
        logoutBtn.className = 'btn-secondary btn-sm';
        logoutBtn.textContent = 'Logout';
        logoutBtn.addEventListener('click', () => performLogout(logoutBtn));

        container.append(identity, logoutBtn);
    };

    populateAuth(authContainer);
    populateAuth(mobileAuthContainer);
}

export function bindMobileDrawer() {
    const openBtn = document.querySelector('#hamburger-btn');
    const closeBtn = document.querySelector('#close-menu-btn');
    const drawer = document.querySelector('#mobile-menu');

    if (!openBtn || !closeBtn || !drawer) return;

    const closeDrawer = () => {
        drawer.classList.remove('is-open');
        document.body.style.overflow = '';
    };

    openBtn.addEventListener('click', () => {
        drawer.classList.add('is-open');
        document.body.style.overflow = 'hidden';
    });

    closeBtn.addEventListener('click', closeDrawer);

    drawer.addEventListener('click', (event) => {
        if (event.target.matches('a')) {
            closeDrawer();
        }
    });
}
