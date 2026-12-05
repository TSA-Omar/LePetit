const db = require('../config/db');

// Listar reservas con filtros (sucursal, estado, término de búsqueda)
exports.getReservas = async (req, res) => {
    try {
        let { sucursal_id, estado, busqueda } = req.query;

        // Restricción estricta por sucursal para rol EncargadoTienda (Vendedor)
        if (req.user && req.user.rol === 'EncargadoTienda') {
            const sedeAsignada = req.user.sucursal_asignada_id;
            if (sucursal_id && parseInt(sucursal_id, 10) !== sedeAsignada) {
                return res.status(403).json({
                    success: false,
                    code: 'STORE_FORBIDDEN',
                    message: 'Acceso denegado: Solo puede consultar reservas de su sucursal asignada.'
                });
            }
            sucursal_id = String(sedeAsignada);
        }

        if (db.isPgConnected()) {
            let sql = `
                SELECT 
                    r.*,
                    s.nombre AS sucursal_nombre,
                    s.direccion AS sucursal_direccion,
                    COALESCE(
                        json_agg(
                            json_build_object(
                                'id', d.id,
                                'variante_id', d.variante_id,
                                'cantidad', d.cantidad,
                                'precio_unitario', d.precio_unitario,
                                'subtotal', d.subtotal,
                                'prenda_nombre', p.nombre,
                                'color', v.color,
                                'talla', v.talla,
                                'sku_variante', v.sku_variante
                            )
                        ) FILTER (WHERE d.id IS NOT NULL), '[]'
                    ) AS items
                FROM trx_reservas r
                JOIN cfg_sucursales s ON s.id = r.sucursal_recojo_id
                LEFT JOIN trx_detalle_reserva d ON d.reserva_id = r.id
                LEFT JOIN cat_variantes v ON v.id = d.variante_id
                LEFT JOIN cat_prendas p ON p.id = v.prenda_id
                WHERE 1=1
            `;
            const params = [];
            let pIdx = 1;

            if (sucursal_id && parseInt(sucursal_id, 10) > 0) {
                sql += ` AND r.sucursal_recojo_id = $${pIdx++}`;
                params.push(parseInt(sucursal_id, 10));
            }
            if (estado && estado !== 'Todos') {
                sql += ` AND r.estado_reserva = $${pIdx++}`;
                params.push(estado);
            }
            if (busqueda) {
                sql += ` AND (
                    r.codigo_reserva ILIKE $${pIdx} OR 
                    r.cliente_nombre ILIKE $${pIdx} OR 
                    r.cliente_apellidos ILIKE $${pIdx} OR 
                    r.cliente_dni ILIKE $${pIdx}
                )`;
                params.push(`%${busqueda}%`);
                pIdx++;
            }

            sql += ` GROUP BY r.id, s.nombre, s.direccion ORDER BY r.fecha_reserva DESC`;
            const result = await db.query(sql, params);

            // Calcular contadores KPIs para la sucursal seleccionada
            const kpiSql = `
                SELECT 
                    COUNT(*) FILTER (WHERE estado_reserva != 'Cancelado') AS reservas_activas,
                    COUNT(*) FILTER (WHERE estado_reserva = 'Pendiente de empaque') AS pendientes_empaque,
                    COUNT(*) FILTER (WHERE estado_reserva = 'Listo para recojo') AS listas_recojo,
                    COUNT(*) FILTER (WHERE estado_reserva = 'Entregado') AS entregados
                FROM trx_reservas
                WHERE ($1::INT IS NULL OR sucursal_recojo_id = $1::INT);
            `;
            const kpiRes = await db.query(kpiSql, [sucursal_id ? parseInt(sucursal_id, 10) : null]);

            return res.json({ 
                success: true, 
                data: result.rows,
                kpis: kpiRes.rows[0],
                source: 'postgresql' 
            });
        }

        // Modo Memoria
        const mock = db.getMockDB();
        let lista = [...mock.reservas];

        if (sucursal_id && parseInt(sucursal_id, 10) > 0) {
            lista = lista.filter(r => r.sucursal_recojo_id === parseInt(sucursal_id, 10));
        }
        if (estado && estado !== 'Todos') {
            lista = lista.filter(r => r.estado_reserva.toLowerCase() === estado.toLowerCase());
        }
        if (busqueda) {
            const b = busqueda.toLowerCase();
            lista = lista.filter(r => 
                r.codigo_reserva.toLowerCase().includes(b) ||
                r.cliente_nombre.toLowerCase().includes(b) ||
                (r.cliente_apellidos && r.cliente_apellidos.toLowerCase().includes(b)) ||
                (r.cliente_dni && r.cliente_dni.includes(b))
            );
        }

        // Orden descendente por fecha
        lista.sort((a, b) => new Date(b.fecha_reserva) - new Date(a.fecha_reserva));

        // Enriquecer con nombres de sucursal
        const enriquecidas = lista.map(r => {
            const suc = mock.sucursales.find(s => s.id === r.sucursal_recojo_id);
            return {
                ...r,
                sucursal_nombre: suc ? suc.nombre : 'Desconocida',
                sucursal_direccion: suc ? suc.direccion : ''
            };
        });

        // Contadores KPI
        const baseKpi = sucursal_id ? mock.reservas.filter(r => r.sucursal_recojo_id === parseInt(sucursal_id, 10)) : mock.reservas;
        const kpis = {
            reservas_activas: baseKpi.filter(r => r.estado_reserva !== 'Cancelado').length,
            pendientes_empaque: baseKpi.filter(r => r.estado_reserva === 'Pendiente de empaque').length,
            listas_recojo: baseKpi.filter(r => r.estado_reserva === 'Listo para recojo').length,
            entregados: baseKpi.filter(r => r.estado_reserva === 'Entregado').length
        };

        return res.json({ success: true, data: enriquecidas, kpis, source: 'memory' });
    } catch (err) {
        console.error('Error en getReservas:', err);
        return res.status(500).json({ success: false, message: 'Error al consultar reservas' });
    }
};

// Crear nueva reserva Click & Collect (Validación y descuento de stock atómico)
exports.crearReserva = async (req, res) => {
    try {
        const {
            cliente_nombre,
            cliente_apellidos,
            cliente_correo,
            cliente_dni,
            cliente_telefono,
            sucursal_recojo_id,
            items,
            metodo_pago,
            notas_entrega,
            descuento
        } = req.body;

        if (!cliente_nombre || !cliente_correo || !cliente_dni || !sucursal_recojo_id || !items || items.length === 0) {
            return res.status(400).json({ 
                success: false, 
                message: 'Faltan campos obligatorios para procesar la reserva' 
            });
        }

        const sid = parseInt(sucursal_recojo_id, 10);
        const desc = parseFloat(descuento || 0);

        // Generar código único de reserva: LP-XXXX (ej. LP-0249)
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        const codigo_reserva = `LP-${randomNum}`;
        const codigo_qr = `LEPETIT-RESERVA-${codigo_reserva}-SEDE-${sid}`;

        if (db.isPgConnected()) {
            const client = await db.getClient();
            try {
                await client.query('BEGIN');

                // 1. Validar y descontar stock por cada item
                let subtotal = 0;
                for (const item of items) {
                    const vid = parseInt(item.variante_id, 10);
                    const qty = parseInt(item.cantidad, 10);

                    // Verificar stock
                    const stkRes = await client.query(
                        'SELECT cantidad_disponible FROM inv_stock_local WHERE variante_id = $1 AND sucursal_id = $2 FOR UPDATE',
                        [vid, sid]
                    );

                    const disponible = stkRes.rows.length > 0 ? stkRes.rows[0].cantidad_disponible : 0;
                    if (disponible < qty) {
                        await client.query('ROLLBACK');
                        return res.status(400).json({
                            success: false,
                            message: `Stock insuficiente en la sucursal seleccionada para el producto variante ID ${vid}. Disponible: ${disponible}, Solicitado: ${qty}.`
                        });
                    }

                    // Descontar stock
                    await client.query(
                        'UPDATE inv_stock_local SET cantidad_disponible = cantidad_disponible - $1, actualizado_en = CURRENT_TIMESTAMP WHERE variante_id = $2 AND sucursal_id = $3',
                        [qty, vid, sid]
                    );

                    subtotal += parseFloat(item.precio_unitario) * qty;
                }

                const total = Math.max(0, subtotal - desc);

                // 2. Insertar cabecera de reserva
                const insReserva = await client.query(`
                    INSERT INTO trx_reservas (
                        codigo_reserva, cliente_nombre, cliente_apellidos, cliente_correo,
                        cliente_dni, cliente_telefono, sucursal_recojo_id, metodo_entrega,
                        metodo_pago, estado_reserva, subtotal, descuento, total, codigo_qr, notas_entrega
                    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
                    RETURNING id;
                `, [
                    codigo_reserva, cliente_nombre, cliente_apellidos || '', cliente_correo,
                    cliente_dni, cliente_telefono || '', sid, 'Click & Collect',
                    metodo_pago || 'Online', 'Pendiente de empaque', subtotal, desc, total, codigo_qr, notas_entrega || ''
                ]);

                const reservaId = insReserva.rows[0].id;

                // 3. Insertar detalles
                for (const item of items) {
                    await client.query(`
                        INSERT INTO trx_detalle_reserva (reserva_id, variante_id, cantidad, precio_unitario, subtotal)
                        VALUES ($1, $2, $3, $4, $5);
                    `, [
                        reservaId, 
                        parseInt(item.variante_id, 10), 
                        parseInt(item.cantidad, 10), 
                        parseFloat(item.precio_unitario),
                        parseFloat(item.precio_unitario) * parseInt(item.cantidad, 10)
                    ]);
                }

                await client.query('COMMIT');

                return res.status(201).json({
                    success: true,
                    message: 'Reserva generada con éxito.',
                    data: {
                        id: reservaId,
                        codigo_reserva,
                        codigo_qr,
                        total,
                        estado_reserva: 'Pendiente de empaque'
                    },
                    source: 'postgresql'
                });
            } catch (txErr) {
                await client.query('ROLLBACK');
                throw txErr;
            } finally {
                client.release();
            }
        }

        // Modo Memoria
        const mock = db.getMockDB();
        let subtotal = 0;

        // Validar stock
        for (const item of items) {
            const vid = parseInt(item.variante_id, 10);
            const qty = parseInt(item.cantidad, 10);
            let stkItem = mock.stock.find(s => s.variante_id === vid && s.sucursal_id === sid);
            
            if (!stkItem || stkItem.cantidad_disponible < qty) {
                const disponible = stkItem ? stkItem.cantidad_disponible : 0;
                return res.status(400).json({
                    success: false,
                    message: `Stock insuficiente en la sucursal seleccionada para el producto seleccionado. Disponible: ${disponible}.`
                });
            }
        }

        // Descontar stock
        for (const item of items) {
            const vid = parseInt(item.variante_id, 10);
            const qty = parseInt(item.cantidad, 10);
            let stkItem = mock.stock.find(s => s.variante_id === vid && s.sucursal_id === sid);
            stkItem.cantidad_disponible -= qty;
            subtotal += parseFloat(item.precio_unitario) * qty;
        }

        const total = Math.max(0, subtotal - desc);
        const nuevaReservaId = mock.reservas.length + 1;
        const nuevaReserva = {
            id: nuevaReservaId,
            codigo_reserva,
            cliente_nombre,
            cliente_apellidos: cliente_apellidos || '',
            cliente_correo,
            cliente_dni,
            cliente_telefono: cliente_telefono || '',
            sucursal_recojo_id: sid,
            metodo_entrega: 'Click & Collect',
            metodo_pago: metodo_pago || 'Online',
            estado_reserva: 'Pendiente de empaque',
            subtotal,
            descuento: desc,
            costo_envio: 0.00,
            total,
            codigo_qr,
            notas_entrega: notas_entrega || '',
            fecha_reserva: new Date().toISOString(),
            items: items.map((it, idx) => ({
                id: (nuevaReservaId * 10) + idx,
                variante_id: it.variante_id,
                nombre_prenda: it.nombre || 'Prenda de moda',
                color: it.color || '',
                talla: it.talla || '',
                cantidad: it.cantidad,
                precio_unitario: it.precio_unitario,
                subtotal: it.precio_unitario * it.cantidad
            }))
        };

        mock.reservas.unshift(nuevaReserva);

        return res.status(201).json({
            success: true,
            message: 'Reserva generada con éxito.',
            data: {
                id: nuevaReservaId,
                codigo_reserva,
                codigo_qr,
                total,
                estado_reserva: 'Pendiente de empaque'
            },
            source: 'memory'
        });
    } catch (err) {
        console.error('Error en crearReserva:', err);
        return res.status(500).json({ success: false, message: 'Error al procesar la reserva' });
    }
};

// Actualizar estado de una reserva (Ej: Pendiente -> Listo para recojo -> Entregado)
exports.actualizarEstado = async (req, res) => {
    try {
        const id = parseInt(req.params.id, 10);
        const { nuevo_estado } = req.body;

        const ESTADOS_VALIDOS = ['Pendiente de empaque', 'Listo para recojo', 'Entregado', 'Cancelado'];
        if (!ESTADOS_VALIDOS.includes(nuevo_estado)) {
            return res.status(400).json({ success: false, message: 'Estado no válido' });
        }

        if (db.isPgConnected()) {
            // Validar sucursal si es EncargadoTienda
            if (req.user && req.user.rol === 'EncargadoTienda') {
                const checkRes = await db.query('SELECT sucursal_recojo_id FROM trx_reservas WHERE id = $1', [id]);
                if (checkRes.rows.length === 0) {
                    return res.status(404).json({ success: false, message: 'Reserva no encontrada' });
                }
                if (checkRes.rows[0].sucursal_recojo_id !== req.user.sucursal_asignada_id) {
                    return res.status(403).json({
                        success: false,
                        code: 'STORE_FORBIDDEN',
                        message: 'Acceso denegado: No puede modificar reservas de otra sucursal.'
                    });
                }
            }

            let sql = `UPDATE trx_reservas SET estado_reserva = $1`;
            if (nuevo_estado === 'Listo para recojo') {
                sql += `, fecha_preparacion = CURRENT_TIMESTAMP`;
            } else if (nuevo_estado === 'Entregado') {
                sql += `, fecha_entrega = CURRENT_TIMESTAMP`;
            }
            sql += ` WHERE id = $2 RETURNING *;`;

            const result = await db.query(sql, [nuevo_estado, id]);
            if (result.rows.length === 0) {
                return res.status(404).json({ success: false, message: 'Reserva no encontrada' });
            }
            return res.json({ 
                success: true, 
                message: `Estado actualizado a "${nuevo_estado}"`, 
                data: result.rows[0],
                source: 'postgresql' 
            });
        }

        // Modo Memoria
        const mock = db.getMockDB();
        const reserva = mock.reservas.find(r => r.id === id);
        if (!reserva) {
            return res.status(404).json({ success: false, message: 'Reserva no encontrada' });
        }

        if (req.user && req.user.rol === 'EncargadoTienda' && reserva.sucursal_recojo_id !== req.user.sucursal_asignada_id) {
            return res.status(403).json({
                success: false,
                code: 'STORE_FORBIDDEN',
                message: 'Acceso denegado: No puede modificar reservas de otra sucursal.'
            });
        }

        reserva.estado_reserva = nuevo_estado;
        if (nuevo_estado === 'Listo para recojo') {
            reserva.fecha_preparacion = new Date().toISOString();
        } else if (nuevo_estado === 'Entregado') {
            reserva.fecha_entrega = new Date().toISOString();
        }

        return res.json({ 
            success: true, 
            message: `Estado actualizado a "${nuevo_estado}"`, 
            data: reserva,
            source: 'memory' 
        });
    } catch (err) {
        console.error('Error en actualizarEstado:', err);
        return res.status(500).json({ success: false, message: 'Error al cambiar estado de reserva' });
    }
};

// Consultar reserva por código (ej. LP-0248)
exports.getReservaByCodigo = async (req, res) => {
    try {
        const { codigo } = req.params;

        if (db.isPgConnected()) {
            const sql = `
                SELECT 
                    r.*, 
                    s.nombre AS sucursal_nombre, 
                    s.direccion AS sucursal_direccion
                FROM trx_reservas r
                JOIN cfg_sucursales s ON s.id = r.sucursal_recojo_id
                WHERE r.codigo_reserva = $1;
            `;
            const result = await db.query(sql, [codigo.toUpperCase()]);
            if (result.rows.length === 0) {
                return res.status(404).json({ success: false, message: 'Código de reserva no encontrado' });
            }
            return res.json({ success: true, data: result.rows[0], source: 'postgresql' });
        }

        const mock = db.getMockDB();
        const reserva = mock.reservas.find(r => r.codigo_reserva.toUpperCase() === codigo.toUpperCase());
        if (!reserva) {
            return res.status(404).json({ success: false, message: 'Código de reserva no encontrado' });
        }
        const suc = mock.sucursales.find(s => s.id === reserva.sucursal_recojo_id);
        return res.json({ 
            success: true, 
            data: { 
                ...reserva, 
                sucursal_nombre: suc ? suc.nombre : 'Desconocida',
                sucursal_direccion: suc ? suc.direccion : ''
            }, 
            source: 'memory' 
        });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Error interno' });
    }
};

// Consultar únicamente las reservas del cliente autenticado (RBAC Cliente)
exports.getMisReservas = async (req, res) => {
    try {
        const userCorreo = (req.user.correo || '').toLowerCase();
        const userId = req.user.id;

        if (db.isPgConnected()) {
            const sql = `
                SELECT 
                    r.*,
                    s.nombre AS sucursal_nombre,
                    s.direccion AS sucursal_direccion,
                    COALESCE(
                        json_agg(
                            json_build_object(
                                'id', d.id,
                                'variante_id', d.variante_id,
                                'cantidad', d.cantidad,
                                'precio_unitario', d.precio_unitario,
                                'subtotal', d.subtotal,
                                'nombre_prenda', p.nombre,
                                'color', v.color,
                                'talla', v.talla
                            )
                        ) FILTER (WHERE d.id IS NOT NULL), '[]'
                    ) AS items
                FROM trx_reservas r
                JOIN cfg_sucursales s ON s.id = r.sucursal_recojo_id
                LEFT JOIN trx_detalle_reserva d ON d.reserva_id = r.id
                LEFT JOIN cat_variantes v ON v.id = d.variante_id
                LEFT JOIN cat_prendas p ON p.id = v.prenda_id
                WHERE LOWER(r.cliente_correo) = $1 OR r.cliente_id = $2
                GROUP BY r.id, s.nombre, s.direccion
                ORDER BY r.fecha_reserva DESC;
            `;
            const result = await db.query(sql, [userCorreo, userId]);
            return res.json({ success: true, data: result.rows, source: 'postgresql' });
        }

        const mock = db.getMockDB();
        const mias = mock.reservas
            .filter(r =>
                (r.cliente_correo && r.cliente_correo.toLowerCase() === userCorreo) ||
                (r.cliente_id && r.cliente_id === userId)
            )
            .sort((a, b) => new Date(b.fecha_reserva) - new Date(a.fecha_reserva))
            .map(r => {
                const suc = mock.sucursales.find(s => s.id === r.sucursal_recojo_id);
                return {
                    ...r,
                    sucursal_nombre: suc ? suc.nombre : 'Desconocida',
                    sucursal_direccion: suc ? suc.direccion : ''
                };
            });

        return res.json({ success: true, data: mias, source: 'memory' });
    } catch (err) {
        console.error('Error en getMisReservas:', err);
        return res.status(500).json({ success: false, message: 'Error al consultar sus reservas' });
    }
};
