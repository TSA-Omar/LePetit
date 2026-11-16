-- ====================================================================
-- SISTEMA DE GESTIÓN DE VENTAS LEPETIT MODA & RETAIL S.A.C.
-- Esquema de Base de Datos Relacional PostgreSQL (3FN)
-- Proyecto: Click & Collect Omnicanal
-- ====================================================================

-- 1. EXTENSIONES Y LIMPIEZA PREVIA (Opcional)
-- DROP TABLE IF EXISTS trx_detalle_reserva CASCADE;
-- DROP TABLE IF EXISTS trx_reservas CASCADE;
-- DROP TABLE IF EXISTS inv_stock_local CASCADE;
-- DROP TABLE IF EXISTS cat_variantes CASCADE;
-- DROP TABLE IF EXISTS cat_prendas CASCADE;
-- DROP TABLE IF EXISTS cfg_sucursales CASCADE;
-- DROP TABLE IF EXISTS sys_usuarios CASCADE;

-- 2. TABLA DE USUARIOS Y ROLES (sys_usuarios)
CREATE TABLE IF NOT EXISTS sys_usuarios (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    correo VARCHAR(120) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    rol VARCHAR(30) NOT NULL CHECK (rol IN ('ClienteRegistrado', 'EncargadoTienda', 'Administrador')),
    dni VARCHAR(15),
    telefono VARCHAR(20),
    direccion VARCHAR(200),
    turno VARCHAR(30),           -- Para personal de tienda (Mañana, Tarde, Completo)
    sucursal_asignada_id INT,    -- Para personal de tienda
    nivel_acceso INT DEFAULT 1,  -- 1: Cliente, 2: Vendedor, 3: Administrador
    activo BOOLEAN DEFAULT TRUE,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. TABLA DE CONFIGURACIÓN DE SUCURSALES (cfg_sucursales)
CREATE TABLE IF NOT EXISTS cfg_sucursales (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    distrito VARCHAR(50) NOT NULL,
    direccion VARCHAR(255) NOT NULL,
    horario VARCHAR(100) NOT NULL DEFAULT 'Lunes a Sábado 10:00 - 20:00',
    telefono VARCHAR(30),
    email VARCHAR(100),
    es_sede_principal BOOLEAN DEFAULT FALSE,
    activo BOOLEAN DEFAULT TRUE,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. TABLA DE CATÁLOGO DE PRENDAS (cat_prendas)
CREATE TABLE IF NOT EXISTS cat_prendas (
    id SERIAL PRIMARY KEY,
    sku VARCHAR(50) NOT NULL UNIQUE,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    categoria VARCHAR(50) NOT NULL, -- Mujer, Hombre, Niños, Calzado, Accesorios
    genero VARCHAR(20) DEFAULT 'Unisex',
    precio_base NUMERIC(10, 2) NOT NULL CHECK (precio_base >= 0),
    imagen_url TEXT,
    destacado BOOLEAN DEFAULT FALSE,
    activo BOOLEAN DEFAULT TRUE,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. TABLA DE VARIANTES DE PRENDA (cat_variantes)
CREATE TABLE IF NOT EXISTS cat_variantes (
    id SERIAL PRIMARY KEY,
    prenda_id INT NOT NULL REFERENCES cat_prendas(id) ON DELETE CASCADE,
    sku_variante VARCHAR(60) NOT NULL UNIQUE,
    color VARCHAR(40) NOT NULL,
    codigo_hex_color VARCHAR(10) DEFAULT '#000000',
    talla VARCHAR(20) NOT NULL,     -- XS, S, M, L, XL, 36, 38, etc.
    precio_adicional NUMERIC(10, 2) DEFAULT 0.00,
    activo BOOLEAN DEFAULT TRUE,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. TABLA DE INVENTARIO LOCAL POR SUCURSAL (inv_stock_local)
-- Clave primaria compuesta para garantizar atomicidad y rapidez de consulta
CREATE TABLE IF NOT EXISTS inv_stock_local (
    variante_id INT NOT NULL REFERENCES cat_variantes(id) ON DELETE CASCADE,
    sucursal_id INT NOT NULL REFERENCES cfg_sucursales(id) ON DELETE CASCADE,
    cantidad_disponible INT NOT NULL DEFAULT 0 CHECK (cantidad_disponible >= 0),
    stock_minimo INT NOT NULL DEFAULT 2 CHECK (stock_minimo >= 0),
    actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (variante_id, sucursal_id)
);

-- 7. TABLA CABECERA DE TRANSACCIONES / RESERVAS CLICK & COLLECT (trx_reservas)
CREATE TABLE IF NOT EXISTS trx_reservas (
    id SERIAL PRIMARY KEY,
    codigo_reserva VARCHAR(30) NOT NULL UNIQUE, -- Formato ej: LP-0248
    cliente_id INT REFERENCES sys_usuarios(id) ON DELETE SET NULL,
    cliente_nombre VARCHAR(120) NOT NULL,
    cliente_apellidos VARCHAR(120) NOT NULL,
    cliente_correo VARCHAR(120) NOT NULL,
    cliente_dni VARCHAR(15) NOT NULL,
    cliente_telefono VARCHAR(25) NOT NULL,
    sucursal_recojo_id INT NOT NULL REFERENCES cfg_sucursales(id),
    metodo_entrega VARCHAR(30) DEFAULT 'Click & Collect',
    metodo_pago VARCHAR(30) DEFAULT 'Online', -- Online / Pago en Tienda
    estado_reserva VARCHAR(40) NOT NULL DEFAULT 'Pendiente de empaque'
        CHECK (estado_reserva IN (
            'Pendiente de empaque',
            'Listo para recojo',
            'Entregado',
            'Cancelado'
        )),
    subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    descuento NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    costo_envio NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    total NUMERIC(10, 2) NOT NULL,
    codigo_qr TEXT,
    notas_entrega TEXT,
    fecha_reserva TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_preparacion TIMESTAMP,
    fecha_entrega TIMESTAMP
);

-- 8. TABLA DETALLE DE TRANSACCIONES / RESERVAS (trx_detalle_reserva)
CREATE TABLE IF NOT EXISTS trx_detalle_reserva (
    id SERIAL PRIMARY KEY,
    reserva_id INT NOT NULL REFERENCES trx_reservas(id) ON DELETE CASCADE,
    variante_id INT NOT NULL REFERENCES cat_variantes(id),
    cantidad INT NOT NULL CHECK (cantidad > 0),
    precio_unitario NUMERIC(10, 2) NOT NULL,
    subtotal NUMERIC(10, 2) NOT NULL
);

-- 9. ÍNDICES PARA OPTIMIZACIÓN DE RENDIMIENTO
CREATE INDEX IF NOT EXISTS idx_cat_prendas_categoria ON cat_prendas(categoria);
CREATE INDEX IF NOT EXISTS idx_cat_variantes_prenda ON cat_variantes(prenda_id);
CREATE INDEX IF NOT EXISTS idx_inv_stock_sucursal ON inv_stock_local(sucursal_id);
CREATE INDEX IF NOT EXISTS idx_trx_reservas_sucursal ON trx_reservas(sucursal_recojo_id);
CREATE INDEX IF NOT EXISTS idx_trx_reservas_estado ON trx_reservas(estado_reserva);
CREATE INDEX IF NOT EXISTS idx_trx_reservas_codigo ON trx_reservas(codigo_reserva);
