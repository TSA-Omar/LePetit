/**
 * LePetit - Cliente de API RESTful con soporte de Autenticación RBAC
 */
const API = {
    baseUrl: '/api',

    getHeaders(extraHeaders = {}) {
        const headers = {
            'Content-Type': 'application/json',
            ...extraHeaders
        };
        const token = localStorage.getItem('lepetit_token');
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        return headers;
    },

    async request(url, options = {}) {
        const headers = this.getHeaders(options.headers || {});
        const res = await fetch(`${this.baseUrl}${url}`, {
            ...options,
            headers
        });

        // Si el backend responde 401 (no autenticado) o 403 (prohibido)
        if (res.status === 401) {
            console.warn('[API Auth] Sesión expirada o no iniciada.');
        }

        return await res.json();
    },

    async getStatus() {
        return await this.request('/status');
    },

    async getSucursales() {
        return await this.request('/sucursales');
    },

    buildQuery(params = {}) {
        const clean = {};
        Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                clean[key] = value;
            }
        });
        const qs = new URLSearchParams(clean).toString();
        return qs ? `?${qs}` : '';
    },

    async getPrendas(params = {}) {
        return await this.request(`/prendas${this.buildQuery(params)}`);
    },

    async getPrendaById(id) {
        return await this.request(`/prendas/${id}`);
    },

    async getStockPorSucursal(sucursalId) {
        return await this.request(`/sucursales/${sucursalId}/stock`);
    },

    async getReservas(params = {}) {
        return await this.request(`/reservas${this.buildQuery(params)}`);
    },

    async getMisReservas() {
        return await this.request('/reservas/mias');
    },

    async getReservaByCodigo(codigo) {
        return await this.request(`/reservas/codigo/${encodeURIComponent(codigo)}`);
    },

    async crearReserva(data) {
        return await this.request('/reservas', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },

    async actualizarEstadoReserva(id, nuevoEstado) {
        return await this.request(`/reservas/${id}/estado`, {
            method: 'PATCH',
            body: JSON.stringify({ nuevo_estado: nuevoEstado })
        });
    },

    async login(correo, password) {
        return await this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ correo, password })
        });
    },

    async getMe() {
        return await this.request('/auth/me');
    },

    async getUsuariosDemo() {
        return await this.request('/auth/usuarios');
    },

    async getAdminMetricas() {
        return await this.request('/admin/metricas');
    },

    async getInventarioGlobal() {
        return await this.request('/admin/inventario');
    },

    async actualizarStock(varianteId, sucursalId, nuevaCantidad) {
        return await this.request('/admin/stock', {
            method: 'PUT',
            body: JSON.stringify({
                variante_id: varianteId,
                sucursal_id: sucursalId,
                nueva_cantidad: nuevaCantidad
            })
        });
    },

    async crearPrenda(data) {
        return await this.request('/admin/prendas', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }
};
