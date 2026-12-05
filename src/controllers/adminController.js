const db = require('../config/db');

// Métricas generales para el panel administrativo
exports.getMetricas = async (req, res) => {
    try {
        if (db.isPgConnected()) {
            const reservasRes = await db.query(`
                SELECT 
                    COUNT(*) AS total_reservas,
                    COALESCE(SUM(total), 0) AS ventas_totales,
                    COUNT(*) FILTER (WHERE estado_reserva = 'Pendiente de empaque') AS pendientes,
                    COUNT(*) FILTER (WHERE estado_reserva = 'Listo para recojo') AS listas,
                    COUNT(*) FILTER (WHERE estado_reserva = 'Entregado') AS entregadas
                FROM trx_reservas;
            `);
            const productosRes = await db.query('SELECT COUNT(*) AS total_prendas FROM cat_prendas WHERE activo = TRUE');
            const stockRes = await db.query('SELECT COALESCE(SUM(cantidad_disponible), 0) AS total_unidades FROM inv_stock_local');
            const sucursalesRes = await db.query('SELECT COUNT(*) AS total_sedes FROM cfg_sucursales WHERE activo = TRUE');

            return res.json({
                success: true,
                data: {
                    ...reservasRes.rows[0],
                    total_prendas: parseInt(productosRes.rows[0].total_prendas, 10),
                    total_unidades: parseInt(stockRes.rows[0].total_unidades, 10),
                    total_sedes: parseInt(sucursalesRes.rows[0].total_sedes, 10)
                },
                source: 'postgresql'
            });
        }

        // Modo Memoria
        const mock = db.getMockDB();
        const totalVentas = mock.reservas.reduce((acc, r) => acc + (parseFloat(r.total) || 0), 0);
        const totalStock = mock.stock.reduce((acc, s) => acc + (s.cantidad_disponible || 0), 0);

        return res.json({
            success: true,
            data: {
                total_reservas: mock.reservas.length,
                ventas_totales: totalVentas.toFixed(2),
                pendientes: mock.reservas.filter(r => r.estado_reserva === 'Pendiente de empaque').length,
                listas: mock.reservas.filter(r => r.estado_reserva === 'Listo para recojo').length,
                entregadas: mock.reservas.filter(r => r.estado_reserva === 'Entregado').length,
                total_prendas: mock.prendas.length,
                total_unidades: totalStock,
                total_sedes: mock.sucursales.length
            },
            source: 'memory'
        });
    } catch (err) {
        console.error('Error en getMetricas:', err);
        return res.status(500).json({ success: false, message: 'Error al obtener métricas' });
    }
};

// Inventario global consolidado por prenda, variante y sucursales
exports.getInventarioGlobal = async (req, res) => {
    try {
        if (db.isPgConnected()) {
            const sql = `
                SELECT 
                    p.id AS prenda_id,
                    p.sku AS prenda_sku,
                    p.nombre AS prenda_nombre,
                    p.categoria,
                    p.precio_base,
                    v.id AS variante_id,
                    v.sku_variante,
                    v.color,
                    v.talla,
                    json_object_agg(s.id, COALESCE(stk.cantidad_disponible, 0)) AS stock_por_sede
                FROM cat_prendas p
                JOIN cat_variantes v ON v.prenda_id = p.id
                CROSS JOIN cfg_sucursales s
                LEFT JOIN inv_stock_local stk ON stk.variante_id = v.id AND stk.sucursal_id = s.id
                WHERE p.activo = TRUE AND v.activo = TRUE
                GROUP BY p.id, v.id
                ORDER BY p.nombre, v.id;
            `;
            const result = await db.query(sql);
            return res.json({ success: true, data: result.rows, source: 'postgresql' });
        }

        // Modo Memoria
        const mock = db.getMockDB();
        const data = [];
        mock.prendas.forEach(p => {
            const vars = mock.variantes.filter(v => v.prenda_id === p.id);
            vars.forEach(v => {
                const stock_por_sede = {};
                mock.sucursales.forEach(s => {
                    const stk = mock.stock.find(item => item.variante_id === v.id && item.sucursal_id === s.id);
                    stock_por_sede[s.id] = stk ? stk.cantidad_disponible : 0;
                });
                data.push({
                    prenda_id: p.id,
                    prenda_sku: p.sku,
                    prenda_nombre: p.nombre,
                    categoria: p.categoria,
                    precio_base: p.precio_base,
                    variante_id: v.id,
                    sku_variante: v.sku_variante,
                    color: v.color,
                    talla: v.talla,
                    stock_por_sede
                });
            });
        });
        return res.json({ success: true, data, source: 'memory' });
    } catch (err) {
        console.error('Error en getInventarioGlobal:', err);
        return res.status(500).json({ success: false, message: 'Error al consultar inventario' });
    }
};

// Actualizar cantidad de stock de una variante en una sede
exports.actualizarStock = async (req, res) => {
    try {
        const { variante_id, sucursal_id, nueva_cantidad } = req.body;

        const vid = parseInt(variante_id, 10);
        const sid = parseInt(sucursal_id, 10);
        const qty = parseInt(nueva_cantidad, 10);

        if (isNaN(vid) || isNaN(sid) || isNaN(qty) || qty < 0) {
            return res.status(400).json({ success: false, message: 'Parámetros inválidos' });
        }

        // Restricción estricta por sucursal para EncargadoTienda
        if (req.user && req.user.rol === 'EncargadoTienda' && sid !== req.user.sucursal_asignada_id) {
            return res.status(403).json({
                success: false,
                code: 'STORE_FORBIDDEN',
                message: 'Acceso denegado: Solo puede ajustar stock de su sucursal asignada.'
            });
        }

        if (db.isPgConnected()) {
            const sql = `
                INSERT INTO inv_stock_local (variante_id, sucursal_id, cantidad_disponible, actualizado_en)
                VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
                ON CONFLICT (variante_id, sucursal_id)
                DO UPDATE SET cantidad_disponible = $3, actualizado_en = CURRENT_TIMESTAMP
                RETURNING *;
            `;
            const result = await db.query(sql, [vid, sid, qty]);
            return res.json({ success: true, message: 'Stock actualizado con éxito', data: result.rows[0], source: 'postgresql' });
        }

        // Modo Memoria
        const mock = db.getMockDB();
        let item = mock.stock.find(s => s.variante_id === vid && s.sucursal_id === sid);
        if (item) {
            item.cantidad_disponible = qty;
        } else {
            mock.stock.push({ variante_id: vid, sucursal_id: sid, cantidad_disponible: qty, stock_minimo: 2 });
        }

        return res.json({ success: true, message: 'Stock actualizado con éxito', source: 'memory' });
    } catch (err) {
        console.error('Error en actualizarStock:', err);
        return res.status(500).json({ success: false, message: 'Error al actualizar stock' });
    }
};

// Crear nueva prenda con variantes
exports.crearPrenda = async (req, res) => {
    try {
        const { sku, nombre, descripcion, categoria, genero, precio_base, imagen_url, variantes } = req.body;

        if (!sku || !nombre || !precio_base || !categoria) {
            return res.status(400).json({ success: false, message: 'Campos obligatorios incompletos' });
        }

        if (db.isPgConnected()) {
            const insP = await db.query(`
                INSERT INTO cat_prendas (sku, nombre, descripcion, categoria, genero, precio_base, imagen_url)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                RETURNING id;
            `, [sku, nombre, descripcion || '', categoria, genero || 'Unisex', parseFloat(precio_base), imagen_url || '']);

            const newPrendaId = insP.rows[0].id;

            if (Array.isArray(variantes)) {
                for (const v of variantes) {
                    const insV = await db.query(`
                        INSERT INTO cat_variantes (prenda_id, sku_variante, color, talla, precio_adicional)
                        VALUES ($1, $2, $3, $4, $5)
                        RETURNING id;
                    `, [newPrendaId, `${sku}-${v.color.substring(0,3).toUpperCase()}-${v.talla}`, v.color, v.talla, 0.00]);
                    
                    const varId = insV.rows[0].id;
                    // Inicializar stock en las 4 sedes
                    const sucs = await db.query('SELECT id FROM cfg_sucursales');
                    for (const s of sucs.rows) {
                        await db.query(`
                            INSERT INTO inv_stock_local (variante_id, sucursal_id, cantidad_disponible)
                            VALUES ($1, $2, $3);
                        `, [varId, s.id, v.stock_inicial || 10]);
                    }
                }
            }

            return res.status(201).json({ success: true, message: 'Prenda registrada con éxito', id: newPrendaId, source: 'postgresql' });
        }

        // Modo Memoria
        const mock = db.getMockDB();
        const newId = mock.prendas.length + 1;
        const newPrenda = {
            id: newId,
            sku,
            nombre,
            descripcion: descripcion || '',
            categoria,
            genero: genero || 'Unisex',
            precio_base: parseFloat(precio_base),
            imagen_url: imagen_url || 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600&auto=format&fit=crop&q=80',
            destacado: false
        };
        mock.prendas.push(newPrenda);

        if (Array.isArray(variantes)) {
            variantes.forEach((v, idx) => {
                const varId = mock.variantes.length + 1;
                mock.variantes.push({
                    id: varId,
                    prenda_id: newId,
                    sku_variante: `${sku}-${v.color.substring(0,3).toUpperCase()}-${v.talla}`,
                    color: v.color,
                    talla: v.talla,
                    precio_adicional: 0
                });
                mock.sucursales.forEach(s => {
                    mock.stock.push({
                        variante_id: varId,
                        sucursal_id: s.id,
                        cantidad_disponible: parseInt(v.stock_inicial || 10, 10),
                        stock_minimo: 2
                    });
                });
            });
        }

        return res.status(201).json({ success: true, message: 'Prenda registrada con éxito', id: newId, source: 'memory' });
    } catch (err) {
        console.error('Error en crearPrenda:', err);
        return res.status(500).json({ success: false, message: 'Error al registrar prenda' });
    }
};
