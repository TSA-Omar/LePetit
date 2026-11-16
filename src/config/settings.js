require('dotenv').config();

module.exports = {
    APP_NAME: "LePetit Sistema de Ventas",
    API_VERSION: "1.0.0",
    PORT: process.env.PORT || 3000,
    TIMEOUT_CONEXION: parseInt(process.env.TIMEOUT_CONEXION || "30", 10),
    MODO_MANTENIMIENTO: process.env.MODO_MANTENIMIENTO === 'true' || false,
    
    // Configuración de PostgreSQL
    DB: {
        user: process.env.PG_USER || 'postgres',
        host: process.env.PG_HOST || 'localhost',
        database: process.env.PG_DATABASE || 'lepetit_db',
        password: process.env.PG_PASSWORD || 'postgres',
        port: parseInt(process.env.PG_PORT || '5432', 10),
        ssl: process.env.PG_SSL === 'true' ? { rejectUnauthorized: false } : false,
        connectionTimeoutMillis: (parseInt(process.env.TIMEOUT_CONEXION || "30", 10)) * 1000
    }
};
