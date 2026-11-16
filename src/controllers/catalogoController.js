const db = require('../config/db');

// Listar catálogo de prendas con variantes y stock
exports.getPrendas = async (req, res) => {
    try {
        const { categoria, genero, busqueda, sucursal_id } = req.query;
        
        if (db.isPgConnected()) {
            let sql = `
                SELECT 
                    p.id, p.sku, p.nombre, p.descripcion, p.categoria, p.genero, 
                    p.precio_base, p.imagen_url, p.destacado,
                    json_agg(
                        json_build_object(
                            'id', v.id,
                            'sku_variante', v.sku_variante,
                            'color', v.color,
                            'codigo_hex_color', v.codigo_hex_color,
                            'talla', v.talla,
                            'precio_adicional', v.precio_adicional
                        )
                    ) AS variantes
                FROM cat_prendas p
                LEFT JOIN cat_variantes v ON v.prenda_id = p.id AND v.activo = TRUE
                WHERE p.activo = TRUE
            `;
            const params = [];
            let pIdx = 1;

            if (categoria && categoria !== 'Todas') {
                sql += ` AND p.categoria = $${pIdx++}`;
                params.push(categoria);
            }
            if (genero && genero !== 'Todos') {
                sql += ` AND p.genero = $${pIdx++}`;
                params.push(genero);
            }
            if (busqueda) {
                sql += ` AND (p.nombre ILIKE $${pIdx} OR p.descripcion ILIKE $${pIdx} OR p.sku ILIKE $${pIdx})`;
                params.push(`%${busqueda}%`);
                pIdx++;
            }

            sql += ` GROUP BY p.id ORDER BY p.destacado DESC, p.id ASC`;
            const result = await db.query(sql, params);
            return res.json({ success: true, data: result.rows, source: 'postgresql' });
        }

        // Modo Memoria
        const mock = db.getMockDB();
        let filtrados = mock.prendas;

        if (categoria && categoria !== 'Todas') {
            filtrados = filtrados.filter(p => p.categoria.toLowerCase() === categoria.toLowerCase());
        }
        if (genero && genero !== 'Todos') {
            filtrados = filtrados.filter(p => p.genero.toLowerCase() === genero.toLowerCase());
        }
        if (busqueda) {
            const b = busqueda.toLowerCase();
            filtrados = filtrados.filter(p => 
                p.nombre.toLowerCase().includes(b) || 
                p.descripcion.toLowerCase().includes(b) || 
                p.sku.toLowerCase().includes(b)
            );
        }

        const data = filtrados.map(p => {
            const vars = mock.variantes.filter(v => v.prenda_id === p.id);
            return {
                ...p,
                variantes: vars
            };
        });

        return res.json({ success: true, data, source: 'memory' });
    } catch (err) {
        console.error('Error en getPrendas:', err);
        return res.status(500).json({ success: false, message: 'Error al obtener catálogo de prendas' });
    }
};

// Obtener detalle de una prenda con disponibilidad multi-sucursal
exports.getPrendaById = async (req, res) => {
    try {
        const id = parseInt(req.params.id, 10);

        if (db.isPgConnected()) {
            const prendaRes = await db.query('SELECT * FROM cat_prendas WHERE id = $1', [id]);
            if (prendaRes.rows.length === 0) {
                return res.status(404).json({ success: false, message: 'Prenda no encontrada' });
            }
            const prenda = prendaRes.rows[0];

            // Obtener variantes con desglose de stock por sede
            const varsRes = await db.query(`
                SELECT 
                    v.id, v.sku_variante, v.color, v.codigo_hex_color, v.talla, v.precio_adicional,
                    json_agg(
                        json_build_object(
                            'sucursal_id', s.id,
                            'sucursal_nombre', s.nombre,
                            'cantidad_disponible', COALESCE(stk.cantidad_disponible, 0),
                            'stock_minimo', COALESCE(stk.stock_minimo, 2)
                        ) ORDER BY s.id ASC
                    ) AS disponibilidad_sedes
                FROM cat_variantes v
                CROSS JOIN cfg_sucursales s
                LEFT JOIN inv_stock_local stk ON stk.variante_id = v.id AND stk.sucursal_id = s.id
                WHERE v.prenda_id = $1 AND v.activo = TRUE AND s.activo = TRUE
                GROUP BY v.id
                ORDER BY v.id ASC
            `, [id]);

            prenda.variantes = varsRes.rows;
            return res.json({ success: true, data: prenda, source: 'postgresql' });
        }

        // Modo Memoria
        const mock = db.getMockDB();
        const prenda = mock.prendas.find(p => p.id === id);
        if (!prenda) {
            return res.status(404).json({ success: false, message: 'Prenda no encontrada' });
        }

        const variantes = mock.variantes.filter(v => v.prenda_id === id).map(v => {
            const disponibilidad_sedes = mock.sucursales.map(s => {
                const stockEntry = mock.stock.find(st => st.variante_id === v.id && st.sucursal_id === s.id);
                return {
                    sucursal_id: s.id,
                    sucursal_nombre: s.nombre,
                    cantidad_disponible: stockEntry ? stockEntry.cantidad_disponible : 0,
                    stock_minimo: stockEntry ? stockEntry.stock_minimo : 2
                };
            });
            return {
                ...v,
                disponibilidad_sedes
            };
        });

        return res.json({ success: true, data: { ...prenda, variantes }, source: 'memory' });
    } catch (err) {
        console.error('Error en getPrendaById:', err);
        return res.status(500).json({ success: false, message: 'Error al consultar prenda' });
    }
};
