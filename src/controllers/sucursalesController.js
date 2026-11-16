const db = require('../config/db');

// Listar todas las sucursales
exports.getSucursales = async (req, res) => {
    try {
        if (db.isPgConnected()) {
            const result = await db.query('SELECT * FROM cfg_sucursales WHERE activo = TRUE ORDER BY id ASC');
            return res.json({ success: true, data: result.rows, source: 'postgresql' });
        }
        const mock = db.getMockDB();
        return res.json({ success: true, data: mock.sucursales.filter(s => s.activo), source: 'memory' });
    } catch (err) {
        console.error('Error en getSucursales:', err);
        return res.status(500).json({ success: false, message: 'Error al obtener sucursales' });
    }
};

// Obtener sucursal por ID
exports.getSucursalById = async (req, res) => {
    try {
        const id = parseInt(req.params.id, 10);
        if (db.isPgConnected()) {
            const result = await db.query('SELECT * FROM cfg_sucursales WHERE id = $1', [id]);
            if (result.rows.length === 0) {
                return res.status(404).json({ success: false, message: 'Sucursal no encontrada' });
            }
            return res.json({ success: true, data: result.rows[0], source: 'postgresql' });
        }
        const mock = db.getMockDB();
        const sucursal = mock.sucursales.find(s => s.id === id);
        if (!sucursal) {
            return res.status(404).json({ success: false, message: 'Sucursal no encontrada' });
        }
        return res.json({ success: true, data: sucursal, source: 'memory' });
    } catch (err) {
        return res.status(500).json({ success: false, message: 'Error interno' });
    }
};

// Consultar stock de todas las prendas en una sucursal específica
exports.getStockPorSucursal = async (req, res) => {
    try {
        const sucursalId = parseInt(req.params.id, 10);
        if (db.isPgConnected()) {
            const query = `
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
                    COALESCE(s.cantidad_disponible, 0) AS stock_disponible,
                    COALESCE(s.stock_minimo, 2) AS stock_minimo
                FROM cat_prendas p
                JOIN cat_variantes v ON v.prenda_id = p.id
                LEFT JOIN inv_stock_local s ON s.variante_id = v.id AND s.sucursal_id = $1
                ORDER BY p.nombre ASC, v.color ASC, v.talla ASC;
            `;
            const result = await db.query(query, [sucursalId]);
            return res.json({ success: true, data: result.rows, source: 'postgresql' });
        }
        
        const mock = db.getMockDB();
        const resultado = [];
        mock.prendas.forEach(p => {
            const variantes = mock.variantes.filter(v => v.prenda_id === p.id);
            variantes.forEach(v => {
                const stockItem = mock.stock.find(s => s.variante_id === v.id && s.sucursal_id === sucursalId);
                resultado.push({
                    prenda_id: p.id,
                    prenda_sku: p.sku,
                    prenda_nombre: p.nombre,
                    categoria: p.categoria,
                    precio_base: p.precio_base,
                    variante_id: v.id,
                    sku_variante: v.sku_variante,
                    color: v.color,
                    talla: v.talla,
                    stock_disponible: stockItem ? stockItem.cantidad_disponible : 0,
                    stock_minimo: stockItem ? stockItem.stock_minimo : 2
                });
            });
        });
        return res.json({ success: true, data: resultado, source: 'memory' });
    } catch (err) {
        console.error('Error en getStockPorSucursal:', err);
        return res.status(500).json({ success: false, message: 'Error al consultar stock' });
    }
};
