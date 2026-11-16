/**
 * LePetit - Gestor de Autenticación y Control de Accesos (Frontend RBAC)
 */
const Auth = {
    userKey: 'lepetit_user',
    tokenKey: 'lepetit_token',

    getUser() {
        try {
            const raw = localStorage.getItem(this.userKey);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    },

    getToken() {
        return localStorage.getItem(this.tokenKey);
    },

    isLoggedIn() {
        return !!(this.getUser() && this.getToken());
    },

    hasRole(roles) {
        const user = this.getUser();
        if (!user) return false;
        if (Array.isArray(roles)) {
            return roles.includes(user.rol);
        }
        return user.rol === roles;
    },

    hasLevel(minLevel) {
        const user = this.getUser();
        if (!user) return false;
        return (user.nivel_acceso || 1) >= minLevel;
    },

    setSession(usuario, token) {
        localStorage.setItem(this.userKey, JSON.stringify(usuario));
        localStorage.setItem(this.tokenKey, token);
    },

    logout(redirectUrl = 'index.html') {
        localStorage.removeItem(this.userKey);
        localStorage.removeItem(this.tokenKey);
        window.location.href = redirectUrl;
    },

    /**
     * Guardia de seguridad para páginas protegidas (vendedor.html, admin.html)
     */
    guard(minLevel = 2, allowedRoles = [], redirect = 'login.html') {
        const user = this.getUser();
        const currentPage = window.location.pathname.split('/').pop() || 'index.html';

        // 1. Si no está logueado
        if (!user || !this.getToken()) {
            console.warn('[Seguridad] Acceso no autenticado bloqueado a:', currentPage);
            window.location.href = `${redirect}?reason=unauthenticated&from=${encodeURIComponent(currentPage)}`;
            return false;
        }

        // 2. Si el rol no tiene el nivel mínimo
        if (user.nivel_acceso < minLevel) {
            console.warn(`[Seguridad] Acceso no autorizado bloqueado. Nivel requerido: ${minLevel}, nivel usuario: ${user.nivel_acceso}`);
            window.location.href = `${redirect}?reason=forbidden&from=${encodeURIComponent(currentPage)}&required=${encodeURIComponent(allowedRoles.join(' o '))}`;
            return false;
        }

        // 3. Si se especificaron roles concretos y el usuario no lo tiene
        if (allowedRoles.length > 0 && !allowedRoles.includes(user.rol)) {
            console.warn('[Seguridad] Rol no permitido:', user.rol);
            window.location.href = `${redirect}?reason=role_mismatch&from=${encodeURIComponent(currentPage)}`;
            return false;
        }

        return true;
    },

    /**
     * Renderiza dinámicamente los botones de sesión en el Header de la tienda
     */
    renderHeaderAuth() {
        const container = document.getElementById('headerAuthSection');
        if (!container) return;

        const user = this.getUser();

        if (!user) {
            container.innerHTML = `
                <a href="login.html" class="auth-header-btn" style="font-size: 0.82rem; font-weight: 600; padding: 6px 14px; border: 1px solid var(--border-color); border-radius: 20px; background: #fff;">
                    Iniciar Sesión
                </a>
            `;
            return;
        }

        let panelLink = '';
        let roleBadge = '';

        if (user.rol === 'Administrador') {
            roleBadge = '<span style="font-size:0.7rem; background:#1c1c1c; color:#c5a059; padding:2px 6px; border-radius:10px; font-weight:600;">Admin</span>';
            panelLink = '<a href="admin.html" style="font-size:0.8rem; font-weight:600; text-decoration:underline;">Panel Admin</a>';
        } else if (user.rol === 'EncargadoTienda') {
            roleBadge = '<span style="font-size:0.7rem; background:#eff6ff; color:#2563eb; padding:2px 6px; border-radius:10px; font-weight:600;">Tienda</span>';
            panelLink = '<a href="vendedor.html" style="font-size:0.8rem; font-weight:600; text-decoration:underline;">Panel Tienda</a>';
        } else {
            roleBadge = '<span style="font-size:0.7rem; background:#f4f1ea; color:#666; padding:2px 6px; border-radius:10px;">Cliente</span>';
        }

        container.innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px; font-size: 0.82rem;">
                <span>Hola, <b>${user.nombre.split(' ')[0]}</b> ${roleBadge}</span>
                ${panelLink}
                <button onclick="Auth.logout()" style="background:none; border:none; color:#c5221f; font-size:0.78rem; cursor:pointer; text-decoration:underline;">
                    Salir
                </button>
            </div>
        `;
    }
};

document.addEventListener('DOMContentLoaded', () => {
    Auth.renderHeaderAuth();
});
