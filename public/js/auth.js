/**
 * LePetit - Gestor de Autenticación y Control de Accesos (Frontend RBAC)
 * Niveles: 1 = ClienteRegistrado, 2 = EncargadoTienda, 3 = Administrador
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

    isStaff() {
        const user = this.getUser();
        return !!(user && (user.rol === 'EncargadoTienda' || user.rol === 'Administrador'));
    },

    getHomeByRole(rol) {
        if (rol === 'Administrador') return 'admin.html';
        if (rol === 'EncargadoTienda') return 'vendedor.html';
        return 'index.html';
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
        if ((user.nivel_acceso || 1) < minLevel) {
            console.warn(`[Seguridad] Acceso no autorizado bloqueado. Nivel requerido: ${minLevel}, nivel usuario: ${user.nivel_acceso}`);
            window.location.href = `${redirect}?reason=forbidden&from=${encodeURIComponent(currentPage)}&required=${encodeURIComponent(allowedRoles.join(' o '))}`;
            return false;
        }

        // 3. Si se especificaron roles concretos y el usuario no lo tiene
        if (allowedRoles.length > 0 && !allowedRoles.includes(user.rol)) {
            console.warn('[Seguridad] Rol no permitido:', user.rol);
            window.location.href = `${redirect}?reason=role_mismatch&from=${encodeURIComponent(currentPage)}&required=${encodeURIComponent(allowedRoles.join(' o '))}`;
            return false;
        }

        return true;
    },

    /**
     * Guardia exclusiva para vistas de compra de cliente (checkout.html)
     * Impide que personal interno (Vendedor/Admin) realice compras como cliente.
     */
    guardClientOnly() {
        const user = this.getUser();
        if (user && (user.rol === 'EncargadoTienda' || user.rol === 'Administrador')) {
            const target = this.getHomeByRole(user.rol);
            window.location.href = target;
            return false;
        }
        return true;
    },

    /**
     * Renderiza dinámicamente la navegación y controles estrictamente según el rol activo
     */
    renderHeaderAuth() {
        const container = document.getElementById('headerAuthSection');
        const announcementArea = document.getElementById('announcementAuthArea');
        const footerHeading = document.getElementById('footerRoleHeading');
        const footerLinks = document.getElementById('footerRoleLinks');
        const cartBtn = document.getElementById('cartHeaderBtn');
        const staffBanner = document.getElementById('staffPreviewBanner');
        const user = this.getUser();

        // 1. Barra de anuncios superior
        if (announcementArea) {
            if (!user) {
                announcementArea.innerHTML = `<a href="login.html">Iniciar Sesión</a>`;
            } else if (user.rol === 'Administrador') {
                announcementArea.innerHTML = `<a href="admin.html">Ir al Panel Administrador</a>`;
            } else if (user.rol === 'EncargadoTienda') {
                announcementArea.innerHTML = `<a href="vendedor.html">Ir al Panel de Tienda</a>`;
            } else {
                announcementArea.innerHTML = `<a href="#" onclick="abrirMisReservasModal(); return false;">Mis Reservas Click & Collect</a>`;
            }
        }

        // 2. Sección de sesión en Header
        if (container) {
            if (!user) {
                container.innerHTML = `
                    <a href="login.html" class="auth-header-btn" style="font-size: 0.82rem; font-weight: 600; padding: 6px 14px; border: 1px solid var(--border-color); border-radius: 20px; background: #fff;">
                        Iniciar Sesión
                    </a>
                `;
            } else {
                let roleLink = '';
                let roleBadge = '';

                if (user.rol === 'Administrador') {
                    roleBadge = '<span style="font-size:0.7rem; background:#1c1c1c; color:#c5a059; padding:2px 8px; border-radius:10px; font-weight:600;">Administrador</span>';
                    roleLink = '<a href="admin.html" style="font-size:0.8rem; font-weight:600; text-decoration:underline; color:#1c1c1c;">Panel Admin</a>';
                } else if (user.rol === 'EncargadoTienda') {
                    roleBadge = '<span style="font-size:0.7rem; background:#eff6ff; color:#2563eb; padding:2px 8px; border-radius:10px; font-weight:600;">Vendedor</span>';
                    roleLink = '<a href="vendedor.html" style="font-size:0.8rem; font-weight:600; text-decoration:underline; color:#2563eb;">Panel Tienda</a>';
                } else {
                    roleBadge = '<span style="font-size:0.7rem; background:#eafbf0; color:#1b7a3e; padding:2px 8px; border-radius:10px; font-weight:600;">Cliente</span>';
                    roleLink = '<button onclick="abrirMisReservasModal()" style="background:none; border:none; font-size:0.8rem; font-weight:600; text-decoration:underline; cursor:pointer; color:#1c1c1c;">Mis Reservas</button>';
                }

                container.innerHTML = `
                    <div style="display: flex; align-items: center; gap: 10px; font-size: 0.82rem;">
                        <span>Hola, <b>${user.nombre.split(' ')[0]}</b> ${roleBadge}</span>
                        ${roleLink}
                        <button onclick="Auth.logout()" style="background:none; border:none; color:#c5221f; font-size:0.78rem; cursor:pointer; text-decoration:underline;">
                            Salir
                        </button>
                    </div>
                `;
            }
        }

        // 3. Visibilidad de carrito y banner de modo consulta para personal interno
        if (cartBtn) {
            cartBtn.style.display = this.isStaff() ? 'none' : 'flex';
        }
        if (staffBanner) {
            if (user && user.rol === 'Administrador') {
                staffBanner.style.display = 'flex';
                staffBanner.innerHTML = `
                    <span><b>Modo Consulta (Administrador):</b> Estás visualizando el catálogo público. Las compras están reservadas al rol Cliente.</span>
                    <a href="admin.html" style="background:#1c1c1c; color:#c5a059; padding:6px 14px; border-radius:6px; font-weight:600; font-size:0.8rem; text-decoration:none;">Volver al Panel Administrador</a>
                `;
            } else if (user && user.rol === 'EncargadoTienda') {
                staffBanner.style.display = 'flex';
                staffBanner.innerHTML = `
                    <span><b>Modo Consulta (Encargado de Tienda):</b> Estás visualizando el catálogo público. Las compras están reservadas al rol Cliente.</span>
                    <a href="vendedor.html" style="background:#2563eb; color:#fff; padding:6px 14px; border-radius:6px; font-weight:600; font-size:0.8rem; text-decoration:none;">Volver al Panel de Tienda</a>
                `;
            } else {
                staffBanner.style.display = 'none';
            }
        }

        // 4. Footer filtrado estrictamente por rol (el cliente nunca ve enlaces de Vendedor/Admin)
        if (footerLinks) {
            if (!user) {
                if (footerHeading) footerHeading.textContent = 'Mi Cuenta';
                footerLinks.innerHTML = `
                    <li><a href="login.html" style="color: var(--accent-gold);">Iniciar Sesión</a></li>
                    <li><a href="checkout.html">Finalizar Compra Click & Collect</a></li>
                `;
            } else if (user.rol === 'ClienteRegistrado') {
                if (footerHeading) footerHeading.textContent = 'Mi Cuenta de Cliente';
                footerLinks.innerHTML = `
                    <li><a href="#" onclick="abrirMisReservasModal(); return false;" style="color: var(--accent-gold);">Ver Mis Reservas</a></li>
                    <li><a href="checkout.html">Ir a mi Bolsa de Compras</a></li>
                    <li><a href="#" onclick="Auth.logout(); return false;">Cerrar Sesión</a></li>
                `;
            } else if (user.rol === 'EncargadoTienda') {
                if (footerHeading) footerHeading.textContent = 'Operación de Tienda';
                footerLinks.innerHTML = `
                    <li><a href="vendedor.html" style="color: var(--accent-gold);">Panel de Tienda (Mi Sede)</a></li>
                    <li><a href="#" onclick="Auth.logout(); return false;">Cerrar Sesión</a></li>
                `;
            } else if (user.rol === 'Administrador') {
                if (footerHeading) footerHeading.textContent = 'Administración General';
                footerLinks.innerHTML = `
                    <li><a href="admin.html" style="color: var(--accent-gold);">Panel Administrador (Global)</a></li>
                    <li><a href="vendedor.html">Supervisión de Reservas por Sede</a></li>
                    <li><a href="/api/status" target="_blank">Diagnóstico API y PostgreSQL</a></li>
                    <li><a href="#" onclick="Auth.logout(); return false;">Cerrar Sesión</a></li>
                `;
            }
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    Auth.renderHeaderAuth();
});
