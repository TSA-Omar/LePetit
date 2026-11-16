/**
 * LePetit - Gestor de Carrito de Compras (Frontend)
 */
const Cart = {
    key: 'lepetit_cart',

    getItems() {
        try {
            const raw = localStorage.getItem(this.key);
            return raw ? JSON.parse(raw) : [];
        } catch (e) {
            return [];
        }
    },

    saveItems(items) {
        localStorage.setItem(this.key, JSON.stringify(items));
        this.updateBadge();
        this.renderDrawer();
    },

    addItem(item) {
        const items = this.getItems();
        // Buscar si ya existe la misma variante
        const existingIndex = items.findIndex(i => i.variante_id === item.variante_id);
        if (existingIndex > -1) {
            items[existingIndex].cantidad += (item.cantidad || 1);
        } else {
            items.push({
                ...item,
                cantidad: item.cantidad || 1
            });
        }
        this.saveItems(items);
        this.showToast(`"${item.nombre}" agregado a tu bolsa`);
    },

    updateQuantity(index, delta) {
        const items = this.getItems();
        if (items[index]) {
            items[index].cantidad += delta;
            if (items[index].cantidad <= 0) {
                items.splice(index, 1);
            }
            this.saveItems(items);
        }
    },

    removeItem(index) {
        const items = this.getItems();
        items.splice(index, 1);
        this.saveItems(items);
    },

    clear() {
        localStorage.removeItem(this.key);
        this.updateBadge();
        this.renderDrawer();
    },

    getSubtotal() {
        const items = this.getItems();
        return items.reduce((sum, item) => sum + (parseFloat(item.precio_unitario) * item.cantidad), 0);
    },

    updateBadge() {
        const badges = document.querySelectorAll('.cart-badge-count');
        const items = this.getItems();
        const totalCount = items.reduce((sum, i) => sum + i.cantidad, 0);
        badges.forEach(b => {
            b.textContent = totalCount;
            b.style.display = totalCount > 0 ? 'flex' : 'none';
        });
    },

    renderDrawer() {
        const container = document.getElementById('cartDrawerItems');
        const subtotalEl = document.getElementById('cartDrawerSubtotal');
        if (!container) return;

        const items = this.getItems();
        if (items.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 40px 20px; color: #888;">
                    <p style="font-weight: 600; font-size: 1.05rem;">Tu bolsa de compras está vacía.</p>
                    <p style="font-size: 0.85rem; margin-top: 6px;">Explora el catálogo y añade tus prendas favoritas.</p>
                </div>
            `;
            if (subtotalEl) subtotalEl.textContent = 'S/ 0.00';
            return;
        }

        container.innerHTML = items.map((item, idx) => `
            <div class="cart-item">
                <img src="${item.imagen_url || 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=200'}" alt="${item.nombre}" class="cart-item-img">
                <div class="cart-item-details">
                    <div class="cart-item-title">${item.nombre}</div>
                    <div class="cart-item-variant">${item.color || 'Estándar'} / Talla ${item.talla || 'M'}</div>
                    <div class="cart-item-price">S/ ${(parseFloat(item.precio_unitario) * item.cantidad).toFixed(2)}</div>
                    <div class="cart-item-qty">
                        <button class="qty-btn" onclick="Cart.updateQuantity(${idx}, -1)">-</button>
                        <span style="font-size: 0.85rem; font-weight: 600;">${item.cantidad}</span>
                        <button class="qty-btn" onclick="Cart.updateQuantity(${idx}, 1)">+</button>
                        <button onclick="Cart.removeItem(${idx})" style="background:none; border:none; color:#c5221f; font-size:0.75rem; margin-left:auto; cursor:pointer;">Eliminar</button>
                    </div>
                </div>
            </div>
        `).join('');

        if (subtotalEl) {
            subtotalEl.textContent = `S/ ${this.getSubtotal().toFixed(2)}`;
        }
    },

    showToast(msg) {
        let toast = document.getElementById('cartToast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'cartToast';
            toast.style.cssText = `
                position: fixed;
                bottom: 24px;
                right: 24px;
                background: #1c1c1c;
                color: #ffffff;
                padding: 12px 20px;
                border-radius: 8px;
                box-shadow: 0 4px 15px rgba(0,0,0,0.2);
                z-index: 1000;
                font-size: 0.88rem;
                display: flex;
                align-items: center;
                gap: 8px;
                transform: translateY(100px);
                transition: transform 0.3s ease;
            `;
            document.body.appendChild(toast);
        }
        toast.innerHTML = `<span>✓</span> <span>${msg}</span>`;
        toast.style.transform = 'translateY(0)';
        setTimeout(() => {
            toast.style.transform = 'translateY(100px)';
        }, 2800);
    }
};

// Toggle del Drawer
function toggleCartDrawer(open) {
    const drawer = document.getElementById('cartDrawer');
    const overlay = document.getElementById('cartOverlay');
    if (!drawer || !overlay) return;

    if (open) {
        Cart.renderDrawer();
        drawer.classList.add('open');
        overlay.classList.add('open');
    } else {
        drawer.classList.remove('open');
        overlay.classList.remove('open');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    Cart.updateBadge();
});
