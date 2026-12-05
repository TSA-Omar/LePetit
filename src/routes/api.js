const express = require('express');
const router = express.Router();

const sucursalesCtrl = require('../controllers/sucursalesController');
const catalogoCtrl = require('../controllers/catalogoController');
const reservasCtrl = require('../controllers/reservasController');
const authCtrl = require('../controllers/authController');
const adminCtrl = require('../controllers/adminController');
const { requireAuth } = require('../middlewares/authMiddleware');
const db = require('../config/db');
const settings = require('../config/settings');

// 1. Estado del sistema e infraestructura
router.get('/status', (req, res) => {
    res.json({
        app: settings.APP_NAME,
        version: settings.API_VERSION,
        modo_mantenimiento: settings.MODO_MANTENIMIENTO,
        db_postgresql: db.isPgConnected() ? 'CONECTADO' : 'MODO_RESPALDO_MEMORIA',
        db_config: {
            host: settings.DB.host,
            database: settings.DB.database,
            puerto: settings.DB.port
        },
        fecha: new Date().toISOString()
    });
});

// 2. Rutas Públicas de Sucursales y Catálogo (Acceso Abierto a Clientes)
router.get('/sucursales', sucursalesCtrl.getSucursales);
router.get('/sucursales/:id', sucursalesCtrl.getSucursalById);
router.get('/sucursales/:id/stock', sucursalesCtrl.getStockPorSucursal);
router.get('/prendas', catalogoCtrl.getPrendas);
router.get('/prendas/:id', catalogoCtrl.getPrendaById);

// 3. Rutas de Creación y Consulta de Reservas (Clientes y Tienda)
router.post('/reservas', reservasCtrl.crearReserva); // Cliente genera reserva
router.get('/reservas/mias', requireAuth(1, ['ClienteRegistrado', 'EncargadoTienda', 'Administrador']), reservasCtrl.getMisReservas);
router.get('/reservas/codigo/:codigo', reservasCtrl.getReservaByCodigo);

// 4. Autenticación y Perfil
router.post('/auth/login', authCtrl.login);
router.get('/auth/me', authCtrl.me);
router.get('/auth/usuarios', requireAuth(3, ['Administrador']), authCtrl.getUsuarios);

// 5. Rutas de Tienda / Vendedor (Requiere rol EncargadoTienda o Administrador - Nivel 2+)
router.get('/reservas', requireAuth(2, ['EncargadoTienda', 'Administrador']), reservasCtrl.getReservas);
router.patch('/reservas/:id/estado', requireAuth(2, ['EncargadoTienda', 'Administrador']), reservasCtrl.actualizarEstado);

// 6. Rutas de Administración Global (Requiere Administrador - Nivel 3)
router.get('/admin/metricas', requireAuth(3, ['Administrador']), adminCtrl.getMetricas);
router.get('/admin/inventario', requireAuth(3, ['Administrador']), adminCtrl.getInventarioGlobal);
router.put('/admin/stock', requireAuth(2, ['EncargadoTienda', 'Administrador']), adminCtrl.actualizarStock);
router.post('/admin/prendas', requireAuth(3, ['Administrador']), adminCtrl.crearPrenda);

module.exports = router;
