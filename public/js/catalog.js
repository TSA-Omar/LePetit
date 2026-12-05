/**
 * LePetit - Controlador de Catálogo Interactivo y Stock por Sede
 */

let currentSucursalId = 1; // Sede por defecto: Miraflores
let currentCategoria = 'Todas';
let prendasData = [];
let sucursalesData = [];
let stockPorSedeData = [];

document.addEventListener('DOMContentLoaded', async () => {
    await initCatalog();
});

async function initCatalog() {
    // 1. Cargar sucursales
    try {
        const sucRes = await API.getSucursales();
        if (sucRes.success) {
            sucursalesData = sucRes.data;
            renderSucursalesSelector(sucursalesData);
        }
    } catch (e) {
        console.error('Error cargando sucursales:', e);
    }

    // 2. Cargar stock de la sucursal actual
    await refreshStockData();

    // 3. Cargar catálogo de prendas
    await loadPrendas();

    // 4. Configurar eventos de búsqueda y filtros
    setupFilters();
}

function renderSucursalesSelector(sucursales) {
    const selector = document.getElementById('globalStoreSelect');
    if (!selector) return;

    selector.innerHTML = sucursales.map(s => `
        <option value="${s.id}" ${s.id === currentSucursalId ? 'selected' : ''}>
            ${s.nombre.replace('LePetit - ', '')}
        </option>
    `).join('');

    selector.addEventListener('change', async (e) => {
        currentSucursalId = parseInt(e.target.value, 10);
        localStorage.setItem('lepetit_preferred_store', currentSucursalId);
        await refreshStockData();
        renderProducts(prendasData);
    });

    const savedStore = localStorage.getItem('lepetit_preferred_store');
    if (savedStore) {
        currentSucursalId = parseInt(savedStore, 10);
        selector.value = currentSucursalId;
    }
}

async function refreshStockData() {
    try {
        const stockRes = await API.getStockPorSucursal(currentSucursalId);
        if (stockRes.success) {
            stockPorSedeData = stockRes.data;
        }
    } catch (e) {
        console.error('Error cargando stock:', e);
    }
}

async function loadPrendas() {
    const grid = document.getElementById('productsGrid');
    if (!grid) return;

    grid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 60px 0; color: #666;">
            <p>Cargando colección exclusiva...</p>
        </div>
    `;

    try {
        const res = await API.getPrendas({
            categoria: currentCategoria !== 'Todas' ? currentCategoria : undefined
        });

        if (res.success) {
            prendasData = res.data;
            renderProducts(prendasData);
        }
    } catch (e) {
        grid.innerHTML = `<p style="grid-column: 1/-1; text-align: center; color: red;">Error al cargar productos.</p>`;
    }
}

function renderProducts(products) {
    const grid = document.getElementById('productsGrid');
    if (!grid) return;

    if (products.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px; color: #888;">
                <p style="font-size: 1.2rem; font-weight: 600;">No se encontraron prendas en esta categoría o búsqueda.</p>
                <p style="font-size: 0.85rem; margin-top: 6px;">Intenta con otros términos o cambia la sucursal de recojo.</p>
            </div>
        `;
        return;
    }

    const isStaffUser = typeof Auth !== 'undefined' && Auth.isStaff();

    grid.innerHTML = products.map(product => {
        // Encontrar la primera variante con stock o la variante por defecto
        const variantes = product.variantes || [];
        const primeraVariante = variantes[0] || { id: 0, color: 'Estándar', talla: 'M' };
        
        // Consultar stock de la primera variante en la sucursal activa
        const stockEntry = stockPorSedeData.find(s => s.variante_id === primeraVariante.id);
        const cantDisponible = stockEntry ? stockEntry.stock_disponible : (product.stock_disponible || 5);

        let stockBadgeClass = 'in-stock';
        let stockText = `Stock disponible (${cantDisponible} unids)`;
        if (cantDisponible === 0) {
            stockBadgeClass = 'out-of-stock';
            stockText = 'Agotado en esta sede';
        } else if (cantDisponible <= 3) {
            stockBadgeClass = 'low-stock';
            stockText = `Últimas ${cantDisponible} unidades`;
        }

        const actionBtnHtml = isStaffUser
            ? `<div style="text-align:center; padding:10px; border-radius:6px; background:#f4f4f5; color:#64748b; font-size:0.78rem; font-weight:600; margin-top:6px;">Solo consulta (Cuenta interna)</div>`
            : `<button class="btn-add-cart" id="btn-add-${product.id}" ${cantDisponible === 0 ? 'disabled' : ''} onclick="handleAddToCart(${product.id})">
                   <span>${cantDisponible === 0 ? 'Sin stock en sede' : 'Agregar a la bolsa'}</span>
               </button>`;

        return `
            <div class="product-card" id="card-p-${product.id}">
                <div class="product-image-container">
                    <img src="${product.imagen_url || 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600'}" alt="${product.nombre}" loading="lazy">
                    <span class="product-badge-cat">${product.categoria}</span>
                </div>
                <div class="product-info">
                    <span class="product-sku">SKU: ${product.sku}</span>
                    <h3 class="product-title">${product.nombre}</h3>
                    <p class="product-desc">${product.descripcion || ''}</p>
                    <div class="product-price">S/ ${parseFloat(product.precio_base).toFixed(2)}</div>

                    <div class="variants-row">
                        <select class="variant-select" id="var-select-${product.id}" onchange="onVariantChange(${product.id})">
                            ${variantes.map(v => `
                                <option value="${v.id}" data-color="${v.color}" data-talla="${v.talla}" data-precio="${parseFloat(product.precio_base) + parseFloat(v.precio_adicional || 0)}">
                                    ${v.color} - Talla ${v.talla}
                                </option>
                            `).join('')}
                        </select>
                    </div>

                    <div class="stock-indicator ${stockBadgeClass}" id="stock-ind-${product.id}">
                        <span class="stock-dot"></span>
                        <span id="stock-text-${product.id}">${stockText}</span>
                    </div>

                    ${actionBtnHtml}
                    
                    <button onclick="verDisponibilidadSedes(${product.id})" style="background: none; border: none; font-size: 0.76rem; color: #666; margin-top: 8px; text-decoration: underline; cursor: pointer;">
                        Ver stock en otras tiendas
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function onVariantChange(productId) {
    const select = document.getElementById(`var-select-${productId}`);
    if (!select) return;

    const selectedOption = select.selectedOptions[0];
    const varianteId = parseInt(selectedOption.value, 10);
    const precio = parseFloat(selectedOption.dataset.precio);

    // Actualizar indicador de stock para esa variante específica
    const stockEntry = stockPorSedeData.find(s => s.variante_id === varianteId);
    const cantDisponible = stockEntry ? stockEntry.stock_disponible : 0;

    const ind = document.getElementById(`stock-ind-${productId}`);
    const indText = document.getElementById(`stock-text-${productId}`);
    const btn = document.getElementById(`btn-add-${productId}`);

    if (ind && indText) {
        ind.className = 'stock-indicator';
        if (cantDisponible === 0) {
            ind.classList.add('out-of-stock');
            indText.textContent = 'Agotado en esta sede';
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = `<span>Sin stock en sede</span>`;
            }
        } else if (cantDisponible <= 3) {
            ind.classList.add('low-stock');
            indText.textContent = `Últimas ${cantDisponible} unidades`;
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = `<span>Agregar a la bolsa</span>`;
            }
        } else {
            ind.classList.add('in-stock');
            indText.textContent = `Stock disponible (${cantDisponible} unids)`;
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = `<span>Agregar a la bolsa</span>`;
            }
        }
    }
}

function handleAddToCart(productId) {
    const product = prendasData.find(p => p.id === productId);
    if (!product) return;

    const select = document.getElementById(`var-select-${productId}`);
    const selectedOption = select ? select.selectedOptions[0] : null;

    const varianteId = selectedOption ? parseInt(selectedOption.value, 10) : (product.variantes[0]?.id || 1);
    const color = selectedOption ? selectedOption.dataset.color : 'Estándar';
    const talla = selectedOption ? selectedOption.dataset.talla : 'M';
    const precio = selectedOption ? parseFloat(selectedOption.dataset.precio) : parseFloat(product.precio_base);

    Cart.addItem({
        prenda_id: product.id,
        variante_id: varianteId,
        nombre: product.nombre,
        color: color,
        talla: talla,
        precio_unitario: precio,
        imagen_url: product.imagen_url,
        cantidad: 1
    });

    toggleCartDrawer(true);
}

function setupFilters() {
    // Chips de categorías
    const chips = document.querySelectorAll('.chip[data-cat]');
    chips.forEach(chip => {
        chip.addEventListener('click', () => {
            chips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            currentCategoria = chip.dataset.cat;
            loadPrendas();
        });
    });

    // Búsqueda en tiempo real con debounce
    const searchInput = document.getElementById('searchInput');
    let debounceTimer;
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                const term = e.target.value.toLowerCase().trim();
                if (!term) {
                    renderProducts(prendasData);
                    return;
                }
                const filtered = prendasData.filter(p => 
                    p.nombre.toLowerCase().includes(term) ||
                    (p.descripcion && p.descripcion.toLowerCase().includes(term)) ||
                    p.sku.toLowerCase().includes(term)
                );
                renderProducts(filtered);
            }, 250);
        });
    }
}

// Modal de Disponibilidad en las 4 sedes de Lima
async function verDisponibilidadSedes(productId) {
    try {
        const res = await API.getPrendaById(productId);
        if (!res.success) return;
        const prenda = res.data;

        let modal = document.getElementById('stockSedesModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'stockSedesModal';
            modal.className = 'modal-overlay';
            modal.addEventListener('click', (ev) => {
                if (ev.target === modal) modal.classList.remove('active');
            });
            document.body.appendChild(modal);
        }

        modal.innerHTML = `
            <div class="confirmation-card" style="text-align: left; max-width: 600px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; border-bottom: 1px solid #eee; padding-bottom: 10px;">
                    <h3 style="font-size: 1.25rem;">Disponibilidad por Sucursales</h3>
                    <button onclick="document.getElementById('stockSedesModal').classList.remove('active')" style="background:none; border:none; font-size:1.4rem; cursor:pointer;">&times;</button>
                </div>
                <div style="display: flex; gap: 16px; margin-bottom: 18px;">
                    <img src="${prenda.imagen_url}" style="width: 80px; height: 100px; object-fit: cover; border-radius: 6px;">
                    <div>
                        <h4 style="font-size: 1.1rem; margin-bottom: 4px;">${prenda.nombre}</h4>
                        <p style="font-size: 0.85rem; color: #666;">Precio base: S/ ${parseFloat(prenda.precio_base).toFixed(2)}</p>
                        <p style="font-size: 0.8rem; color: #888;">Verifica qué tiendas cuentan con stock inmediato para retiro Click & Collect.</p>
                    </div>
                </div>

                <div style="overflow-x: auto;">
                    <table style="width: 100%; border-collapse: collapse; font-size: 0.85rem;">
                        <thead>
                            <tr style="background: #f8f6f2; text-align: left;">
                                <th style="padding: 8px 12px; border-bottom: 1px solid #ddd;">Variante</th>
                                ${sucursalesData.map(s => `<th style="padding: 8px 12px; border-bottom: 1px solid #ddd;">${s.distrito}</th>`).join('')}
                            </tr>
                        </thead>
                        <tbody>
                            ${prenda.variantes.map(v => `
                                <tr>
                                    <td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-weight: 600;">${v.color} - Talla ${v.talla}</td>
                                    ${(v.disponibilidad_sedes || []).map(ds => `
                                        <td style="padding: 8px 12px; border-bottom: 1px solid #eee;">
                                            ${ds.cantidad_disponible > 3 
                                                ? `<span style="color: #1b7a3e; font-weight: 600;">${ds.cantidad_disponible} unids</span>`
                                                : ds.cantidad_disponible > 0
                                                    ? `<span style="color: #c97a00; font-weight: 600;">${ds.cantidad_disponible} unids</span>`
                                                    : `<span style="color: #c5221f;">Agotado</span>`}
                                        </td>
                                    `).join('')}
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>

                <button class="btn-checkout" style="margin-top: 20px;" onclick="document.getElementById('stockSedesModal').classList.remove('active')">
                    Entendido, continuar comprando
                </button>
            </div>
        `;

        modal.classList.add('active');
    } catch (e) {
        console.error('Error al ver disponibilidad:', e);
    }
}

// Modal "Mis Reservas" exclusivo para que el cliente consulte únicamente sus propios pedidos
async function abrirMisReservasModal() {
    if (typeof Auth === 'undefined' || !Auth.isLoggedIn()) {
        window.location.href = 'login.html?from=index.html';
        return;
    }

    let modal = document.getElementById('misReservasModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'misReservasModal';
        modal.className = 'modal-overlay';
        modal.addEventListener('click', (ev) => {
            if (ev.target === modal) modal.classList.remove('active');
        });
        document.body.appendChild(modal);
    }

    modal.innerHTML = `
        <div class="confirmation-card" style="text-align: left; max-width: 680px; max-height: 85vh; overflow-y: auto;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; border-bottom: 1px solid #eee; padding-bottom: 10px;">
                <div>
                    <h3 style="font-size: 1.25rem;">Mis Reservas Click & Collect</h3>
                    <p style="font-size: 0.8rem; color: #666;">Historial personal de pedidos realizados con tu cuenta</p>
                </div>
                <button onclick="document.getElementById('misReservasModal').classList.remove('active')" style="background:none; border:none; font-size:1.5rem; cursor:pointer;">&times;</button>
            </div>
            <div id="misReservasContenido" style="padding: 20px 0; text-align: center; color: #666;">
                Cargando tus reservas...
            </div>
        </div>
    `;
    modal.classList.add('active');

    try {
        const res = await API.getMisReservas();
        const cont = document.getElementById('misReservasContenido');
        if (!cont) return;

        if (!res.success) {
            cont.innerHTML = `<p style="color:#c5221f;">${res.message || 'No se pudieron cargar tus reservas.'}</p>`;
            return;
        }

        const lista = res.data || [];
        if (lista.length === 0) {
            cont.innerHTML = `
                <p style="color:#666; margin-bottom: 12px;">Aún no tienes reservas registradas con tu cuenta.</p>
                <button class="btn-checkout" onclick="document.getElementById('misReservasModal').classList.remove('active')">Explorar Catálogo</button>
            `;
            return;
        }

        cont.style.textAlign = 'left';
        cont.innerHTML = lista.map(r => {
            let statusColor = '#9a6b00';
            let statusBg = '#fff8e6';
            if (r.estado_reserva === 'Listo para recojo') {
                statusColor = '#1b7a3e';
                statusBg = '#eafbf0';
            } else if (r.estado_reserva === 'Entregado') {
                statusColor = '#334155';
                statusBg = '#f1f5f9';
            }
            const itemsHtml = (r.items || []).map(it =>
                `<li style="font-size:0.82rem; color:#444;">${it.nombre_prenda || 'Prenda'} (${it.color || ''}, Talla ${it.talla || ''}) x ${it.cantidad}</li>`
            ).join('');

            return `
                <div style="border: 1px solid #e5e7eb; border-radius: 8px; padding: 14px; margin-bottom: 12px; background: #fafafa;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; flex-wrap:wrap; gap:8px;">
                        <div>
                            <b style="font-size:0.95rem;">Pedido #${r.codigo_reserva}</b>
                            <span style="font-size:0.78rem; color:#666; margin-left:8px;">${new Date(r.fecha_reserva).toLocaleDateString('es-PE')}</span>
                        </div>
                        <span style="font-size:0.75rem; font-weight:600; padding:3px 10px; border-radius:12px; color:${statusColor}; background:${statusBg};">
                            ${r.estado_reserva}
                        </span>
                    </div>
                    <p style="font-size:0.82rem; color:#555; margin-bottom:6px;">
                        <b>Sede de recojo:</b> ${r.sucursal_nombre || 'Sucursal LePetit'} — ${r.sucursal_direccion || ''}
                    </p>
                    <ul style="padding-left: 18px; margin: 6px 0;">${itemsHtml}</ul>
                    <div style="text-align:right; font-weight:700; font-size:0.9rem; margin-top:8px;">
                        Total: S/ ${parseFloat(r.total).toFixed(2)}
                    </div>
                </div>
            `;
        }).join('');
    } catch (e) {
        const cont = document.getElementById('misReservasContenido');
        if (cont) cont.innerHTML = `<p style="color:#c5221f;">Error de conexión al consultar tus reservas.</p>`;
    }
}

// Abrir modal de Mis Reservas automáticamente si llega con ?mis_reservas=1
document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mis_reservas') === '1' && typeof Auth !== 'undefined' && Auth.isLoggedIn() && !Auth.isStaff()) {
        setTimeout(abrirMisReservasModal, 250);
    }
});
