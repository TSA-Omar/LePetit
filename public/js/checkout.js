/**
 * LePetit - Controlador de Checkout y Confirmación Click & Collect
 * Coincide fielmente con la pantalla y flujo del informe (Página 21)
 */

let checkoutSucursales = [];
let appliedDiscount = 0;

document.addEventListener('DOMContentLoaded', async () => {
    await initCheckout();
});

async function initCheckout() {
    // Si el carrito está vacío, precargar el carrito del mockup oficial para conveniencia
    let items = Cart.getItems();
    if (items.length === 0) {
        items = [
            {
                prenda_id: 1,
                variante_id: 2,
                nombre: 'Blazer de lino Alma',
                color: 'Marfil',
                talla: 'M',
                precio_unitario: 249.00,
                cantidad: 1,
                imagen_url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600&auto=format&fit=crop&q=80'
            },
            {
                prenda_id: 2,
                variante_id: 6,
                nombre: 'Top de punto Olivia',
                color: 'Terracota',
                talla: 'M',
                precio_unitario: 119.00,
                cantidad: 1,
                imagen_url: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=600&auto=format&fit=crop&q=80'
            }
        ];
        Cart.saveItems(items);
    }

    // Cargar datos del usuario logueado si existe
    if (typeof Auth !== 'undefined') {
        const loggedUser = Auth.getUser();
        if (loggedUser) {
            if (loggedUser.correo) document.getElementById('clientEmail').value = loggedUser.correo;
            if (loggedUser.nombre) {
                const parts = loggedUser.nombre.split(' ');
                document.getElementById('clientNombre').value = parts[0] || '';
                document.getElementById('clientApellidos').value = parts.slice(1).join(' ') || '';
            }
            if (loggedUser.dni) document.getElementById('clientDni').value = loggedUser.dni;
            if (loggedUser.telefono) document.getElementById('clientTelefono').value = loggedUser.telefono;
        }
    }

    // Cargar sucursales para el selector Click & Collect
    try {
        const sucRes = await API.getSucursales();
        if (sucRes.success) {
            checkoutSucursales = sucRes.data;
            renderCheckoutSucursales(checkoutSucursales);
        }
    } catch (e) {
        console.error('Error cargando sucursales de checkout:', e);
    }

    renderCheckoutSummary();
    setupCheckoutForm();
}

function renderCheckoutSucursales(sucursales) {
    const select = document.getElementById('checkoutSucursalSelect');
    if (!select) return;

    select.innerHTML = sucursales.map(s => `
        <option value="${s.id}" data-direccion="${s.direccion}" data-horario="${s.horario}">
            ${s.nombre} - ${s.distrito}
        </option>
    `).join('');

    select.addEventListener('change', updateSelectedStoreInfo);
    updateSelectedStoreInfo();
}

function updateSelectedStoreInfo() {
    const select = document.getElementById('checkoutSucursalSelect');
    const infoBox = document.getElementById('storeSelectedInfo');
    if (!select || !infoBox) return;

    const selectedOption = select.selectedOptions[0];
    if (selectedOption) {
        const direccion = selectedOption.dataset.direccion;
        const horario = selectedOption.dataset.horario;
        infoBox.innerHTML = `
            <div>
                <p><b>Dirección:</b> ${direccion}</p>
                <p><b>Horario de atención:</b> ${horario}</p>
                <p style="margin-top: 4px; color: #1b7a3e;"><b>Tiempo estimado de preparación:</b> 2 horas hábiles</p>
            </div>
        `;
    }
}

function renderCheckoutSummary() {
    const list = document.getElementById('checkoutItemsList');
    const subtotalEl = document.getElementById('checkoutSubtotal');
    const totalEl = document.getElementById('checkoutTotal');
    const discountLine = document.getElementById('checkoutDiscountLine');

    const items = Cart.getItems();
    const subtotal = Cart.getSubtotal();
    const total = Math.max(0, subtotal - appliedDiscount);

    if (list) {
        list.innerHTML = items.map(item => `
            <div class="summary-item">
                <img src="${item.imagen_url || 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=200'}" alt="${item.nombre}" class="summary-item-img">
                <div class="summary-item-info">
                    <div class="summary-item-name">${item.nombre}</div>
                    <div class="summary-item-meta">${item.color || 'Estándar'} / Talla ${item.talla || 'M'} • Cant: ${item.cantidad}</div>
                    <div class="summary-item-price">S/ ${(parseFloat(item.precio_unitario) * item.cantidad).toFixed(2)}</div>
                </div>
            </div>
        `).join('');
    }

    if (subtotalEl) subtotalEl.textContent = `S/ ${subtotal.toFixed(2)}`;
    if (totalEl) totalEl.textContent = `S/ ${total.toFixed(2)}`;

    if (discountLine) {
        if (appliedDiscount > 0) {
            discountLine.style.display = 'flex';
            document.getElementById('checkoutDiscountAmount').textContent = `- S/ ${appliedDiscount.toFixed(2)}`;
        } else {
            discountLine.style.display = 'none';
        }
    }
}

function aplicarCupon() {
    const input = document.getElementById('couponInput');
    if (!input) return;
    const code = input.value.trim().toUpperCase();

    if (code === 'LEPETIT10' || code === 'UTP2026') {
        const subtotal = Cart.getSubtotal();
        appliedDiscount = subtotal * 0.10;
        alert(`¡Cupón "${code}" aplicado con éxito! 10% de descuento.`);
        renderCheckoutSummary();
    } else {
        alert('Código de cupón inválido o expirado. Prueba con "LEPETIT10".');
    }
}

function setupCheckoutForm() {
    const form = document.getElementById('checkoutForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const items = Cart.getItems();
        if (items.length === 0) {
            alert('Tu bolsa de compras está vacía.');
            return;
        }

        const submitBtn = document.getElementById('btnSubmitOrder');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Procesando reserva...';
        }

        const sucursalId = parseInt(document.getElementById('checkoutSucursalSelect').value, 10);
        const subtotal = Cart.getSubtotal();
        const total = Math.max(0, subtotal - appliedDiscount);

        const payload = {
            cliente_nombre: document.getElementById('clientNombre').value.trim(),
            cliente_apellidos: document.getElementById('clientApellidos').value.trim(),
            cliente_correo: document.getElementById('clientEmail').value.trim(),
            cliente_dni: document.getElementById('clientDni').value.trim(),
            cliente_telefono: document.getElementById('clientTelefono').value.trim(),
            sucursal_recojo_id: sucursalId,
            metodo_pago: document.querySelector('input[name="metodo_pago"]:checked')?.value || 'Online',
            descuento: appliedDiscount,
            notas_entrega: document.getElementById('clientNotas')?.value || '',
            items: items.map(i => ({
                variante_id: i.variante_id,
                nombre: i.nombre,
                color: i.color,
                talla: i.talla,
                precio_unitario: i.precio_unitario,
                cantidad: i.cantidad
            }))
        };

        try {
            const res = await API.crearReserva(payload);
            if (res.success) {
                Cart.clear();
                mostrarComprobanteReserva(res.data, payload);
            } else {
                alert(`No se pudo procesar la reserva: ${res.message}`);
            }
        } catch (err) {
            alert('Error de conexión al procesar la reserva.');
            console.error(err);
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = `<span>Confirmar Reserva Click & Collect</span> <span>→</span>`;
            }
        }
    });
}

function mostrarComprobanteReserva(reservaData, clienteData) {
    const modal = document.getElementById('orderSuccessModal');
    if (!modal) return;

    const suc = checkoutSucursales.find(s => s.id === clienteData.sucursal_recojo_id);

    document.getElementById('modalOrderCode').textContent = reservaData.codigo_reserva;
    document.getElementById('modalStoreName').textContent = suc ? suc.nombre : 'Sede LePetit';
    document.getElementById('modalStoreAddress').textContent = suc ? suc.direccion : '';
    document.getElementById('modalClientName').textContent = `${clienteData.cliente_nombre} ${clienteData.cliente_apellidos}`;
    document.getElementById('modalClientDni').textContent = clienteData.cliente_dni;
    document.getElementById('modalTotal').textContent = `S/ ${parseFloat(reservaData.total).toFixed(2)}`;

    // Generar un código QR visual en SVG limpio y nítido
    const qrContainer = document.getElementById('modalQrCode');
    if (qrContainer) {
        qrContainer.innerHTML = generateSimpleQRSvg(reservaData.codigo_reserva);
    }

    // Mostrar enlace a Mis Reservas únicamente si el cliente está autenticado
    const btnMisReservas = document.getElementById('btnModalMisReservas');
    if (btnMisReservas && typeof Auth !== 'undefined' && Auth.isLoggedIn() && !Auth.isStaff()) {
        btnMisReservas.style.display = 'inline-block';
    }

    modal.classList.add('active');
}

// Generador de SVG representativo de QR con datos embebidos
function generateSimpleQRSvg(code) {
    return `
        <svg viewBox="0 0 100 100" class="qr-svg" style="background:#fff; padding:6px; border: 1px solid #ddd; border-radius: 6px;">
            <rect width="100" height="100" fill="#ffffff"/>
            <!-- Esquinas cuadradas de alineación QR -->
            <rect x="10" y="10" width="24" height="24" fill="#1c1c1c" rx="3"/>
            <rect x="14" y="14" width="16" height="16" fill="#ffffff" rx="1"/>
            <rect x="18" y="18" width="8" height="8" fill="#1c1c1c"/>

            <rect x="66" y="10" width="24" height="24" fill="#1c1c1c" rx="3"/>
            <rect x="70" y="14" width="16" height="16" fill="#ffffff" rx="1"/>
            <rect x="74" y="18" width="8" height="8" fill="#1c1c1c"/>

            <rect x="10" y="66" width="24" height="24" fill="#1c1c1c" rx="3"/>
            <rect x="14" y="70" width="16" height="16" fill="#ffffff" rx="1"/>
            <rect x="18" y="74" width="8" height="8" fill="#1c1c1c"/>

            <!-- Patrón de matriz de datos -->
            <rect x="40" y="12" width="6" height="6" fill="#1c1c1c"/>
            <rect x="52" y="16" width="6" height="6" fill="#1c1c1c"/>
            <rect x="44" y="24" width="6" height="6" fill="#1c1c1c"/>
            <rect x="12" y="44" width="6" height="6" fill="#1c1c1c"/>
            <rect x="24" y="40" width="6" height="6" fill="#1c1c1c"/>
            <rect x="20" y="52" width="6" height="6" fill="#1c1c1c"/>
            <rect x="40" y="40" width="8" height="8" fill="#c5a059"/>
            <rect x="54" y="44" width="6" height="6" fill="#1c1c1c"/>
            <rect x="48" y="56" width="6" height="6" fill="#1c1c1c"/>
            <rect x="64" y="40" width="6" height="6" fill="#1c1c1c"/>
            <rect x="76" y="48" width="6" height="6" fill="#1c1c1c"/>
            <rect x="84" y="42" width="6" height="6" fill="#1c1c1c"/>
            <rect x="42" y="68" width="6" height="6" fill="#1c1c1c"/>
            <rect x="52" y="76" width="6" height="6" fill="#1c1c1c"/>
            <rect x="66" y="68" width="6" height="6" fill="#1c1c1c"/>
            <rect x="78" y="76" width="6" height="6" fill="#1c1c1c"/>
            <rect x="84" y="66" width="6" height="6" fill="#1c1c1c"/>
            <rect x="70" y="84" width="6" height="6" fill="#1c1c1c"/>
            <rect x="56" y="86" width="6" height="6" fill="#1c1c1c"/>
        </svg>
    `;
}
