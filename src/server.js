const express = require('express');
const path = require('path');
const cors = require('cors');
const morgan = require('morgan');
const config = require('./config/settings');
const db = require('./config/db');
const apiRoutes = require('./routes/api');

const app = express();

// Middlewares globales
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Modo Mantenimiento
app.use((req, res, next) => {
    if (config.MODO_MANTENIMIENTO && !req.path.startsWith('/api/status')) {
        return res.status(503).json({
            error: 'Servicio en mantenimiento programado. Intente nuevamente en breve.'
        });
    }
    next();
});

// Servir archivos estáticos del Frontend
app.use(express.static(path.join(__dirname, '../public')));

// Enrutador de API REST
app.use('/api', apiRoutes);

// Fallback para rutas no encontradas de API
app.use('/api', (req, res) => {
    res.status(404).json({ success: false, message: 'Endpoint de API no encontrado' });
});

// Manejador global de errores
app.use((err, req, res, next) => {
    console.error('[Error no controlado]:', err);
    res.status(500).json({ success: false, message: 'Error interno en el servidor LePetit' });
});

// Inicialización de la base de datos y arranque del servidor
async function startServer() {
    await db.initDatabase();

    const server = app.listen(config.PORT, () => {
        console.log('================================================================');
        console.log(` ✨ ${config.APP_NAME} v${config.API_VERSION}`);
        console.log(` 🚀 Servidor web activo en: http://localhost:${config.PORT}`);
        console.log('================================================================');
        console.log(` 🛍️  Portal Cliente:       http://localhost:${config.PORT}/`);
        console.log(` 🛒  Checkout Click&Collect: http://localhost:${config.PORT}/checkout.html`);
        console.log(` 👔  Panel Vendedor:       http://localhost:${config.PORT}/vendedor.html`);
        console.log(` ⚙️  Panel Administrador:  http://localhost:${config.PORT}/admin.html`);
        console.log(` 🔌  API Status:           http://localhost:${config.PORT}/api/status`);
        console.log('================================================================');
    });

    return server;
}

if (require.main === module) {
    startServer();
}

module.exports = { app, startServer };
