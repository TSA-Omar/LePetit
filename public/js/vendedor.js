/**
 * LePetit - Controlador de Panel de Tienda y Vendedor
 * Coincide fielmente con el Mockup Oficial del informe (Página 22)
 */

let vendorSucursales = [];
let activeSucursalId = 1; // 1: Miraflores (Tienda Principal)
let reservasData = [];
let vendorStockData = [];
let activeVendorTab = 'reservas';

document.addEventListener('DOMContentLoaded', async () => {
    initDateDisplay();
    await initVendorPanel();
});

function initDateDisplay() {
    const dateEl = document.getElementById('vendorDateDisplay');
    if (dateEl) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        const today = new Date().toLocaleDateString('es-PE', options);
        dateEl.textContent = today.charAt(0).toUpperCase() + today.slice(1);
    }
}

async function initVendorPanel() {
    const currentUser = Auth.getUser();
    if (currentUser) {
        const nameEl = document.getElementById('vendorUserName');
        const roleEl = document.getElementById('vendorUserRole');
        const avatarEl = document.getElementById('vendorAvatar');
        const adminLink = document.getElementById('adminMenuLink');

        if (nameEl) nameEl.textContent = currentUser.nombre;
        if (roleEl) roleEl.textContent = currentUser.rol === 'Administrador' ? 'Administrador General' : `Encargada de Tienda (${currentUser.turno || 'Turno Activo'})`;
        if (avatarEl) {
            const initials = currentUser.nombre.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
            avatarEl.textContent = initials;
        }
        if (adminLink && currentUser.rol === 'Administrador') {
            adminLink.style.display = 'block';
            const rootCrumb = document.getElementById('vendorBreadcrumbRoot');
            if (rootCrumb) rootCrumb.textContent = 'Supervisión Global';
        }

        // Si es encargado de tienda, fijar su sucursal asignada
        if (currentUser.rol === 'EncargadoTienda' && currentUser.sucursal_asignada_id) {
            activeSucursalId = currentUser.sucursal_asignada_id;
        }
    }

    try {
        const sucRes = await API.getSucursales();
        if (sucRes.success) {
            vendorSucursales = sucRes.data;
            renderVendorStoreSelect(vendorSucursales);
        }
    } catch (e) {
        console.error('Error cargando sucursales de vendedor:', e);
    }

    await loadReservas();
    await loadVendorStock();
    setupVendorEvents();
}

function renderVendorStoreSelect(sucursales) {
    const select = document.getElementById('vendorStoreSelect');
    if (!select) return;

    const currentUser = Auth.getUser();
    const isAdmin = currentUser && currentUser.rol === 'Administrador';

    // Si es vendedor de sede, filtrar únicamente a su sede
    let sucursalesPermitidas = sucursales;
    if (!isAdmin && currentUser && currentUser.sucursal_asignada_id) {
        sucursalesPermitidas = sucursales.filter(s => s.id === currentUser.sucursal_asignada_id);
    }

    select.innerHTML = sucursalesPermitidas.map(s => `
        <option value="${s.id}" ${s.id === activeSucursalId ? 'selected' : ''}>
            ${s.nombre} ${s.es_sede_principal ? '(Tienda Principal)' : ''}
        </option>
    `).join('');

    // Si solo tiene una sucursal permitida, deshabilitar cambio de sede
    if (sucursalesPermitidas.length <= 1) {
        select.disabled = true;
        select.title = "Tu cuenta está asignada exclusivamente a esta sucursal física.";
    } else {
        select.disabled = false;
    }

    select.addEventListener('change', async (e) => {
        activeSucursalId = parseInt(e.target.value, 10);
        await loadReservas();
        await loadVendorStock();
    });
}

function switchVendorTab(tab) {
    activeVendorTab = tab;
    const secReservas = document.getElementById('vendorSectionReservas');
    const secStock = document.getElementById('vendorSectionStock');
    const navReservas = document.getElementById('navReservasSede');
    const navStock = document.getElementById('navStockSede');
    const crumb = document.getElementById('vendorBreadcrumbSection');

    if (secReservas) secReservas.style.display = tab === 'reservas' ? 'block' : 'none';
    if (secStock) secStock.style.display = tab === 'stock' ? 'block' : 'none';
    if (navReservas) navReservas.classList.toggle('active', tab === 'reservas');
    if (navStock) navStock.classList.toggle('active', tab === 'stock');
    if (crumb) crumb.textContent = tab === 'reservas' ? 'Reservas Web' : 'Stock de mi Sede';

    if (tab === 'stock') {
        loadVendorStock();
    } else {
        loadReservas();
    }
}

async function loadVendorStock() {
    const tbody = document.getElementById('vendorStockTableBody');
    const titleEl = document.getElementById('vendorStockTableTitle');
    if (!tbody) return;

    const activeSuc = vendorSucursales.find(s => s.id === activeSucursalId);
    if (titleEl && activeSuc) {
        titleEl.textContent = `Inventario Local — ${activeSuc.nombre}`;
    }

    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:30px; color:#64748b;">Cargando stock de la sucursal...</td></tr>`;

    try {
        const res = await API.getStockPorSucursal(activeSucursalId);
        if (res.success) {
            vendorStockData = res.data || [];
            renderVendorStockTable(vendorStockData);
        }
    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:30px; color:#c5221f;">Error al cargar stock de la sede.</td></tr>`;
    }
}

function renderVendorStockTable(items) {
    const tbody = document.getElementById('vendorStockTableBody');
    const footerEl = document.getElementById('vendorStockFooter');
    if (!tbody) return;

    if (items.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:30px; color:#64748b;">No se encontraron prendas en el inventario de esta sede.</td></tr>`;
        return;
    }

    if (footerEl) {
        footerEl.textContent = `Mostrando ${items.length} variantes en tu sede asignada`;
    }

    tbody.innerHTML = items.map(it => {
        const qty = it.stock_disponible ?? 0;
        let color = '#1b7a3e';
        if (qty === 0) color = '#c5221f';
        else if (qty <= 3) color = '#c97a00';

        const descSafe = `${it.prenda_nombre || 'Prenda'} - ${it.color || ''} (${it.talla || ''})`.replace(/'/g, '');
        return `
            <tr>
                <td>
                    <b>${it.prenda_nombre || 'Prenda'}</b>
                    <div style="font-size:0.72rem; color:#64748b; font-family:monospace;">${it.sku_variante || it.prenda_sku || ''}</div>
                </td>
                <td><span class="product-badge-cat" style="position:static;">${it.categoria || '-'}</span></td>
                <td><b>${it.color || '-'}</b> / Talla ${it.talla || '-'}</td>
                <td><span style="font-weight:700; color:${color};">${qty} unids</span></td>
                <td>
                    <button class="btn-table-action btn-pack" onclick="ajustarStockSede(${it.variante_id}, '${descSafe}', ${qty})">
                        Ajustar Stock
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

async function ajustarStockSede(varianteId, itemDesc, actualQty) {
    const nuevoStock = prompt(`Ajustar stock en tu sucursal para:\n${itemDesc}\n\nCantidad actual: ${actualQty}\nNueva cantidad física:`, actualQty);
    if (nuevoStock !== null && !isNaN(parseInt(nuevoStock, 10)) && parseInt(nuevoStock, 10) >= 0) {
        try {
            const res = await API.actualizarStock(varianteId, activeSucursalId, parseInt(nuevoStock, 10));
            if (res.success) {
                await loadVendorStock();
                alert('Stock de sucursal actualizado correctamente.');
            } else {
                alert('Error: ' + (res.message || 'No autorizado para esta sede.'));
            }
        } catch (e) {
            alert('Error de conexión al actualizar stock.');
        }
    }
}

async function loadReservas() {
    const tableBody = document.getElementById('reservasTableBody');
    if (!tableBody) return;

    const estadoFilter = document.getElementById('filterEstado')?.value || 'Todos';
    const searchQuery = document.getElementById('searchReservaInput')?.value || '';

    tableBody.innerHTML = `
        <tr>
            <td colspan="6" style="text-align: center; padding: 40px; color: #64748b;">
                Cargando cola de pedidos Click & Collect...
            </td>
        </tr>
    `;

    try {
        const res = await API.getReservas({
            sucursal_id: activeSucursalId,
            estado: estadoFilter !== 'Todos' ? estadoFilter : undefined,
            busqueda: searchQuery ? searchQuery : undefined
        });

        if (res.success) {
            reservasData = res.data;
            renderKpis(res.kpis);
            renderReservasTable(reservasData);
        }
    } catch (e) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 30px; color: #c5221f;">
                    Error al cargar reservas de la sucursal.
                </td>
            </tr>
        `;
    }
}

function renderKpis(kpis) {
    if (!kpis) return;
    const kpiActivas = document.getElementById('kpiReservasActivas');
    const kpiPendientes = document.getElementById('kpiPendientesEmpaque');
    const kpiListas = document.getElementById('kpiListasRecojo');

    if (kpiActivas) kpiActivas.textContent = kpis.reservas_activas || 0;
    if (kpiPendientes) kpiPendientes.textContent = kpis.pendientes_empaque || 0;
    if (kpiListas) kpiListas.textContent = kpis.listas_recojo || 0;
}

function renderReservasTable(reservas) {
    const tableBody = document.getElementById('reservasTableBody');
    const countEl = document.getElementById('reservasCountFooter');
    if (!tableBody) return;

    if (reservas.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 40px; color: #64748b;">
                    No se encontraron pedidos en la cola para esta sucursal o filtro seleccionado.
                </td>
            </tr>
        `;
        if (countEl) countEl.textContent = 'Mostrando 0 reservas';
        return;
    }

    if (countEl) {
        countEl.textContent = `Mostrando ${reservas.length} reserva${reservas.length > 1 ? 's' : ''}`;
    }

    tableBody.innerHTML = reservas.map(r => {
        // Generar texto resumen de artículos
        const items = r.items || [];
        const itemsText = items.map(it => 
            `${it.nombre_prenda || 'Prenda'} (${it.color || 'Var'}, Talla ${it.talla || 'M'}) × ${it.cantidad}`
        ).join('<br>') || '1 artículo de moda';

        // Estilos del badge de estado
        let badgeClass = 'badge-pendiente';
        if (r.estado_reserva === 'Listo para recojo') badgeClass = 'badge-listo';
        else if (r.estado_reserva === 'Entregado') badgeClass = 'badge-entregado';
        else if (r.estado_reserva === 'Cancelado') badgeClass = 'badge-cancelado';

        // Botones de acción dinámicos
        let actionButtons = `
            <button class="btn-table-action btn-view" onclick="verDetalleReserva(${r.id})">
                Ver
            </button>
        `;

        if (r.estado_reserva === 'Pendiente de empaque') {
            actionButtons = `
                <button class="btn-table-action btn-pack" onclick="cambiarEstadoReserva(${r.id}, 'Listo para recojo')">
                    Empacar
                </button>
                ${actionButtons}
            `;
        } else if (r.estado_reserva === 'Listo para recojo') {
            actionButtons = `
                <button class="btn-table-action btn-deliver" onclick="abrirModalEntrega(${r.id})">
                    Entregar
                </button>
                ${actionButtons}
            `;
        }

        return `
            <tr>
                <td>
                    <span class="order-code-badge">#${r.codigo_reserva}</span>
                    <div style="font-size: 0.7rem; color: #94a3b8; margin-top: 4px;">
                        ${new Date(r.fecha_reserva).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                </td>
                <td class="client-name-cell">
                    <b>${r.cliente_nombre} ${r.cliente_apellidos || ''}</b>
                    <span>DNI: ${r.cliente_dni || 'No reg.'} • Tel: ${r.cliente_telefono || '-'}</span>
                </td>
                <td class="items-preview-cell">${itemsText}</td>
                <td style="font-weight: 700; color: #0f172a;">S/ ${parseFloat(r.total).toFixed(2)}</td>
                <td>
                    <span class="badge-status ${badgeClass}">
                        ● ${r.estado_reserva}
                    </span>
                </td>
                <td>
                    <div class="action-buttons-cell">
                        ${actionButtons}
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

async function cambiarEstadoReserva(id, nuevoEstado) {
    try {
        const res = await API.actualizarEstadoReserva(id, nuevoEstado);
        if (res.success) {
            await loadReservas();
        } else {
            alert('Error al actualizar estado: ' + res.message);
        }
    } catch (e) {
        alert('Error de conexión');
    }
}

function abrirModalEntrega(reservaId) {
    const reserva = reservasData.find(r => r.id === reservaId);
    if (!reserva) return;

    let modal = document.getElementById('entregaModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'entregaModal';
        modal.className = 'modal-overlay';
        modal.addEventListener('click', (ev) => {
            if (ev.target === modal) modal.classList.remove('active');
        });
        document.body.appendChild(modal);
    }

    modal.innerHTML = `
        <div class="panel-modal">
            <div class="panel-modal-header">
                <h3>Validación y Entrega de Pedido</h3>
                <button onclick="document.getElementById('entregaModal').classList.remove('active')" style="background:none; border:none; font-size:1.4rem; cursor:pointer;">&times;</button>
            </div>
            <div style="margin-bottom: 16px;">
                <p>Estás a punto de confirmar la entrega en counter para:</p>
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin: 10px 0;">
                    <p><b>Pedido:</b> #${reserva.codigo_reserva}</p>
                    <p><b>Cliente:</b> ${reserva.cliente_nombre} ${reserva.cliente_apellidos || ''}</p>
                    <p><b>DNI Registrado:</b> ${reserva.cliente_dni}</p>
                    <p><b>Total Cobrado:</b> S/ ${parseFloat(reserva.total).toFixed(2)}</p>
                </div>
            </div>
            
            <div style="margin-bottom: 20px;">
                <label style="display:block; font-size:0.82rem; font-weight:600; margin-bottom:6px;">Verificar DNI presentado por el cliente:</label>
                <input type="text" id="inputVerifyDni" class="form-control" placeholder="Ingrese el DNI del cliente o escanee QR" value="${reserva.cliente_dni}">
            </div>

            <div style="display: flex; gap: 10px; justify-content: flex-end;">
                <button onclick="document.getElementById('entregaModal').classList.remove('active')" class="btn-refresh" style="padding: 10px 16px;">
                    Cancelar
                </button>
                <button onclick="confirmarEntrega(${reserva.id})" class="btn-deliver" style="padding: 10px 18px; font-size: 0.88rem;">
                    Confirmar y Finalizar Entrega
                </button>
            </div>
        </div>
    `;

    modal.classList.add('active');
}

async function confirmarEntrega(reservaId) {
    const inputDni = document.getElementById('inputVerifyDni')?.value.trim();
    if (!inputDni) {
        alert('Por favor verifique el DNI presentado.');
        return;
    }

    await cambiarEstadoReserva(reservaId, 'Entregado');
    document.getElementById('entregaModal').classList.remove('active');
    alert('¡Entrega registrada y finalizada con éxito! Stock auditado.');
}

function verDetalleReserva(reservaId) {
    const r = reservasData.find(item => item.id === reservaId);
    if (!r) return;

    let modal = document.getElementById('detalleReservaModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'detalleReservaModal';
        modal.className = 'modal-overlay';
        modal.addEventListener('click', (ev) => {
            if (ev.target === modal) modal.classList.remove('active');
        });
        document.body.appendChild(modal);
    }

    const items = r.items || [];

    modal.innerHTML = `
        <div class="panel-modal" style="max-width: 580px;">
            <div class="panel-modal-header">
                <h3>Detalle de Reserva #${r.codigo_reserva}</h3>
                <button onclick="document.getElementById('detalleReservaModal').classList.remove('active')" style="background:none; border:none; font-size:1.4rem; cursor:pointer;">&times;</button>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px; font-size: 0.85rem;">
                <div>
                    <span style="color:#64748b;">Cliente:</span>
                    <p><b>${r.cliente_nombre} ${r.cliente_apellidos || ''}</b></p>
                    <p>DNI: ${r.cliente_dni} | Tel: ${r.cliente_telefono}</p>
                    <p>Email: ${r.cliente_correo}</p>
                </div>
                <div>
                    <span style="color:#64748b;">Sede de Recojo:</span>
                    <p><b>${r.sucursal_nombre}</b></p>
                    <p>${r.sucursal_direccion}</p>
                    <p>Método Pago: <b>${r.metodo_pago}</b></p>
                </div>
            </div>

            <h4 style="font-size: 0.95rem; margin-bottom: 8px;">Prendas Reservadas:</h4>
            <div style="max-height: 200px; overflow-y: auto; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px; margin-bottom: 16px;">
                ${items.map(it => `
                    <div style="display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #f1f5f9; font-size: 0.85rem;">
                        <div>
                            <b>${it.nombre_prenda}</b>
                            <div style="color: #64748b; font-size: 0.78rem;">${it.color} / Talla ${it.talla} × ${it.cantidad}</div>
                        </div>
                        <div style="font-weight: 600;">S/ ${(parseFloat(it.precio_unitario) * it.cantidad).toFixed(2)}</div>
                    </div>
                `).join('')}
            </div>

            <div style="display: flex; justify-content: space-between; font-size: 1.1rem; font-weight: 700; margin-bottom: 20px;">
                <span>Total a Pagar:</span>
                <span>S/ ${parseFloat(r.total).toFixed(2)}</span>
            </div>

            <button onclick="document.getElementById('detalleReservaModal').classList.remove('active')" class="btn-refresh" style="width: 100%; padding: 12px; font-weight: 600; justify-content: center;">
                Cerrar
            </button>
        </div>
    `;

    modal.classList.add('active');
}

function setupVendorEvents() {
    const estadoFilter = document.getElementById('filterEstado');
    if (estadoFilter) {
        estadoFilter.addEventListener('change', loadReservas);
    }

    const searchInput = document.getElementById('searchReservaInput');
    let searchDebounce;
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            clearTimeout(searchDebounce);
            searchDebounce = setTimeout(loadReservas, 300);
        });
    }

    const btnRefresh = document.getElementById('btnRefreshReservas');
    if (btnRefresh) {
        btnRefresh.addEventListener('click', () => {
            if (activeVendorTab === 'stock') loadVendorStock();
            else loadReservas();
        });
    }

    const searchStock = document.getElementById('searchStockSedeInput');
    if (searchStock) {
        searchStock.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase().trim();
            if (!term) {
                renderVendorStockTable(vendorStockData);
                return;
            }
            const filtered = vendorStockData.filter(it =>
                (it.prenda_nombre || '').toLowerCase().includes(term) ||
                (it.color || '').toLowerCase().includes(term) ||
                (it.sku_variante || '').toLowerCase().includes(term)
            );
            renderVendorStockTable(filtered);
        });
    }
}
