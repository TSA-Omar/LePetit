/**
 * LePetit - Controlador de Panel de Administración y Auditoría Global
 */

let adminSucursales = [];
let inventarioGlobalData = [];

document.addEventListener('DOMContentLoaded', async () => {
    await initAdmin();
});

async function initAdmin() {
    const currentUser = Auth.getUser();
    if (currentUser) {
        const nameEl = document.getElementById('adminUserName');
        const roleEl = document.getElementById('adminUserRole');
        const avatarEl = document.getElementById('adminAvatar');
        if (nameEl) nameEl.textContent = currentUser.nombre;
        if (roleEl) roleEl.textContent = 'Administrador General';
        if (avatarEl) {
            const initials = currentUser.nombre.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
            avatarEl.textContent = initials;
        }
    }

    try {
        const sucRes = await API.getSucursales();
        if (sucRes.success) {
            adminSucursales = sucRes.data;
        }
    } catch (e) {
        console.error('Error cargando sucursales admin:', e);
    }

    await loadMetricas();
    await loadInventarioGlobal();
    await loadUsuariosAdmin();
    setupAdminEvents();
}

function switchAdminTab(tab) {
    const secInv = document.getElementById('adminSectionInventario');
    const secUsr = document.getElementById('adminSectionUsuarios');
    const navInv = document.getElementById('navAdminInventario');
    const navUsr = document.getElementById('navAdminUsuarios');

    if (secInv) secInv.style.display = tab === 'inventario' ? 'block' : 'none';
    if (secUsr) secUsr.style.display = tab === 'usuarios' ? 'block' : 'none';
    if (navInv) navInv.classList.toggle('active', tab === 'inventario');
    if (navUsr) navUsr.classList.toggle('active', tab === 'usuarios');

    if (tab === 'usuarios') loadUsuariosAdmin();
}

async function loadUsuariosAdmin() {
    const tbody = document.getElementById('adminUsuariosTableBody');
    if (!tbody) return;

    try {
        const res = await API.getUsuariosDemo();
        if (!res.success) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:#c5221f;">${res.message || 'Acceso restringido'}</td></tr>`;
            return;
        }
        const usuarios = res.data || [];
        tbody.innerHTML = usuarios.map(u => {
            const suc = adminSucursales.find(s => s.id === u.sucursal_asignada_id);
            let badgeStyle = 'background:#eafbf0; color:#1b7a3e;';
            let permisos = 'Catálogo, carrito, checkout y Mis Reservas';
            if (u.rol === 'Administrador') {
                badgeStyle = 'background:#1c1c1c; color:#c5a059;';
                permisos = 'Control total: Inventario 4 sedes, alta prendas, métricas y usuarios';
            } else if (u.rol === 'EncargadoTienda') {
                badgeStyle = 'background:#eff6ff; color:#2563eb;';
                permisos = 'Reservas y stock únicamente de su sucursal asignada';
            }

            return `
                <tr>
                    <td><b>${u.nombre}</b></td>
                    <td>${u.correo}</td>
                    <td><span style="padding:3px 10px; border-radius:12px; font-size:0.75rem; font-weight:600; ${badgeStyle}">${u.rol}</span></td>
                    <td><b>Nivel ${u.nivel_acceso || 1}</b></td>
                    <td>${u.rol === 'Administrador' ? 'Todas las sedes (Global)' : (suc ? suc.nombre : 'No aplica (Cliente)')}</td>
                    <td style="font-size:0.8rem; color:#475569;">${permisos}</td>
                </tr>
            `;
        }).join('');
    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:#c5221f;">Error al consultar usuarios.</td></tr>`;
    }
}

async function loadMetricas() {
    try {
        const res = await API.getAdminMetricas();
        if (res.success) {
            const m = res.data;
            const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
            setTxt('mTotalVentas', `S/ ${parseFloat(m.ventas_totales || 0).toFixed(2)}`);
            setTxt('mTotalReservas', m.total_reservas || 0);
            setTxt('mTotalPrendas', m.total_prendas || 0);
            setTxt('mTotalUnidades', m.total_unidades || 0);
            setTxt('mPendientes', m.pendientes || 0);
            setTxt('mListas', m.listas || 0);
            setTxt('mEntregadas', m.entregadas || 0);
        }
    } catch (e) {
        console.error('Error cargando métricas:', e);
    }
}

async function loadInventarioGlobal() {
    const tableBody = document.getElementById('inventarioTableBody');
    const theadRow = document.getElementById('inventarioTheadRow');
    if (!tableBody) return;

    tableBody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 30px;">Cargando inventario global...</td></tr>`;

    try {
        const res = await API.getInventarioGlobal();
        if (res.success) {
            inventarioGlobalData = res.data;

            // Renderizar encabezados de sedes si aún no están
            if (theadRow) {
                theadRow.innerHTML = `
                    <th>Prenda & SKU</th>
                    <th>Categoría</th>
                    <th>Variante</th>
                    <th>Precio Base</th>
                    ${adminSucursales.map(s => `<th>Stock: ${s.distrito}</th>`).join('')}
                    <th>Acciones</th>
                `;
            }

            renderInventarioTable(inventarioGlobalData);
        }
    } catch (e) {
        tableBody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: red;">Error al cargar inventario global.</td></tr>`;
    }
}

function renderInventarioTable(items) {
    const tableBody = document.getElementById('inventarioTableBody');
    if (!tableBody) return;

    if (items.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 30px;">No hay registros en el inventario.</td></tr>`;
        return;
    }

    tableBody.innerHTML = items.map(item => {
        const stockCells = adminSucursales.map(s => {
            const qty = item.stock_por_sede ? (item.stock_por_sede[s.id] ?? 0) : 0;
            let color = '#1b7a3e'; // Verde
            if (qty === 0) color = '#c5221f'; // Rojo
            else if (qty <= 3) color = '#c97a00'; // Amarillo

            return `
                <td>
                    <span style="font-weight: 700; color: ${color};">${qty} unids</span>
                    <button onclick="ajustarStockModal(${item.variante_id}, ${s.id}, '${item.prenda_nombre} - ${item.color}', '${s.nombre}', ${qty})" 
                            style="background:none; border:none; color:#2563eb; cursor:pointer; font-size:0.75rem; margin-left:4px; text-decoration:underline;" title="Editar stock">
                        Editar
                    </button>
                </td>
            `;
        }).join('');

        return `
            <tr>
                <td>
                    <b>${item.prenda_nombre}</b>
                    <div style="font-size: 0.72rem; color: #64748b; font-family: monospace;">${item.sku_variante || item.prenda_sku}</div>
                </td>
                <td><span class="product-badge-cat" style="position: static;">${item.categoria}</span></td>
                <td><b>${item.color}</b> / Talla ${item.talla}</td>
                <td style="font-weight: 600;">S/ ${parseFloat(item.precio_base).toFixed(2)}</td>
                ${stockCells}
                <td>
                    <button class="btn-table-action btn-view" onclick="alert('Detalle completo del producto SKU ${item.prenda_sku}')">
                        Audit
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function ajustarStockModal(varianteId, sucursalId, itemDesc, sucursalNombre, actualQty) {
    const nuevoStock = prompt(`Ajustar stock para:\n${itemDesc}\nEn: ${sucursalNombre}\n\nCantidad actual: ${actualQty}\nIngrese nueva cantidad física:`, actualQty);

    if (nuevoStock !== null && !isNaN(parseInt(nuevoStock, 10)) && parseInt(nuevoStock, 10) >= 0) {
        ejecutarAjusteStock(varianteId, sucursalId, parseInt(nuevoStock, 10));
    }
}

async function ejecutarAjusteStock(varianteId, sucursalId, cantidad) {
    try {
        const res = await API.actualizarStock(varianteId, sucursalId, cantidad);
        if (res.success) {
            await loadInventarioGlobal();
            await loadMetricas();
            alert('¡Stock actualizado correctamente en base de datos!');
        } else {
            alert('Error: ' + res.message);
        }
    } catch (e) {
        alert('Error de conexión con el servidor.');
    }
}

function abrirModalNuevaPrenda() {
    const modal = document.getElementById('nuevaPrendaModal');
    if (modal) modal.classList.add('active');
}

function cerrarModalNuevaPrenda() {
    const modal = document.getElementById('nuevaPrendaModal');
    if (modal) modal.classList.remove('active');
}

function setupAdminEvents() {
    const form = document.getElementById('nuevaPrendaForm');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const sku = document.getElementById('pSku').value.trim();
            const nombre = document.getElementById('pNombre').value.trim();
            const categoria = document.getElementById('pCategoria').value;
            const genero = document.getElementById('pGenero').value;
            const precio_base = parseFloat(document.getElementById('pPrecio').value);
            const imagen_url = document.getElementById('pImagen').value.trim();
            const color = document.getElementById('pColor').value.trim();
            const talla = document.getElementById('pTalla').value.trim();
            const stock_inicial = parseInt(document.getElementById('pStockInicial').value, 10) || 10;

            const payload = {
                sku,
                nombre,
                categoria,
                genero,
                precio_base,
                imagen_url,
                variantes: [
                    { color, talla, stock_inicial }
                ]
            };

            try {
                const res = await API.crearPrenda(payload);
                if (res.success) {
                    cerrarModalNuevaPrenda();
                    form.reset();
                    await loadInventarioGlobal();
                    await loadMetricas();
                    alert('¡Prenda y variantes registradas con éxito en PostgreSQL!');
                } else {
                    alert('Error: ' + res.message);
                }
            } catch (err) {
                alert('Error al registrar prenda.');
            }
        });
    }

    const searchInput = document.getElementById('searchInventarioInput');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase().trim();
            if (!term) {
                renderInventarioTable(inventarioGlobalData);
                return;
            }
            const filtered = inventarioGlobalData.filter(i => 
                i.prenda_nombre.toLowerCase().includes(term) ||
                i.prenda_sku.toLowerCase().includes(term) ||
                (i.sku_variante && i.sku_variante.toLowerCase().includes(term)) ||
                i.color.toLowerCase().includes(term)
            );
            renderInventarioTable(filtered);
        });
    }
}
