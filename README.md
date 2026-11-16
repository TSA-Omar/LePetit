# LePetit — Sistema de Gestión de Ventas y Click & Collect Omnicanal

> **Universidad Tecnológica del Perú (UTP)**  
> **Facultad de Ingeniería — Escuela Profesional de Ingeniería de Sistemas y Software**  
> **Curso:** Herramientas de Desarrollo (Ciclo 8)  
> **Proyecto:** Propuesta de Implementación de un Sistema de Gestión de Ventas para la Tienda LePetit  
> **Autor:** Tito Salinas, Omar Jhon — U23231820  
> **Asesor:** Mg. Ing. Yerren Huima, Marcos Teodoro  
> **Lima - 2026**

---

### Contactos del Proyecto
- Contacto módulo recojo en tienda: recojo@lepetit.com
- Contacto módulo catálogo: catalogo@lepetit.com

---

## 1. Descripción del Proyecto

**LePetit MODA & RETAIL S.A.C.** es una empresa comercial dedicada a la venta de prendas de vestir, calzado y accesorios de moda en Lima Metropolitana. Este proyecto implementa una solución tecnológica omnicanal basada en el modelo **Click & Collect**, permitiendo a los clientes explorar el catálogo dinámico, consultar el semáforo de disponibilidad física por sucursal en tiempo real, reservar sus prendas y retirarlas sin costo en cualquiera de sus 4 sedes estratégicas:

1. **LePetit - Miraflores:** Av. Larco 435, Miraflores (Sede Principal)
2. **LePetit - Surco:** Av. Primavera 620, Chacarilla
3. **LePetit - San Miguel:** Av. La Marina 2000, C.C. Plaza San Miguel
4. **LePetit - Plaza Norte:** Av. Alfredo Mendiola 1400, C.C. Plaza Norte

---

## 2. Arquitectura Tecnológica

- **Frontend:** Interfaz web moderna, interactiva y responsive en JavaScript (ES6+), HTML5 y CSS3 respetando la paleta institucional y los mockups oficiales del informe.
- **Backend:** Servicios API RESTful desarrollados en JavaScript / Node.js con Express, arquitectura por capas (rutas, controladores, modelos y configuración).
- **Base de Datos:** **PostgreSQL** normalizada en Tercera Forma Normal (3FN), con claves foráneas, índices de rendimiento y claves primarias compuestas (`variante_id`, `sucursal_id`) para inventario multi-sede. Incorpora además un adaptador híbrido que permite ejecución en memoria inmediata en caso el motor PostgreSQL local aún no esté iniciado.
- **Control de Versiones:** Git con estrategia de ramificación por módulos funcionales (`main`, `develop`, `feature/modulo-catalogo`, `feature/modulo-sucursales`, `feature/modulo-recojo-tienda`).

---

## 3. Modelo de Base de Datos Relacional (3FN)

El script DDL se ubica en [`database/schema.sql`](database/schema.sql) y los datos iniciales en [`database/seed.sql`](database/seed.sql):

- **`sys_usuarios`:** Usuarios del sistema con roles (`ClienteRegistrado`, `EncargadoTienda`, `Administrador`).
- **`cfg_sucursales`:** Catálogo de las 4 tiendas físicas de Lima con direcciones y horarios.
- **`cat_prendas`:** Maestro de prendas de vestir (SKU, nombre, categoría, precio base, imágenes).
- **`cat_variantes`:** Variantes de color, código hexadecimal, talla y SKU específico.
- **`inv_stock_local`:** Tabla asociativa crítica `(variante_id, sucursal_id)` para el control de stock atómico por tienda.
- **`trx_reservas`:** Cabecera de transacciones Click & Collect con código único (ej: `LP-0248`), QR y estados (`Pendiente de empaque`, `Listo para recojo`, `Entregado`, `Cancelado`).
- **`trx_detalle_reserva`:** Detalle de variantes, cantidades y subtotales asociados a la reserva.

---

## 4. Estructura del Proyecto

```text
Proyecto Lepetit/
├── database/
│   ├── schema.sql           # Esquema relacional PostgreSQL (DDL + Índices)
│   └── seed.sql             # Datos de prueba de las 4 sedes, catálogo y pedidos
├── src/
│   ├── config/
│   │   ├── db.js            # Conexión Pool PostgreSQL y adaptador híbrido
│   │   └── settings.js      # Parámetros (APP_NAME, TIMEOUT_CONEXION, MODO_MANTENIMIENTO)
│   ├── controllers/
│   │   ├── catalogoController.js   # Catálogo, filtros y stock por sede
│   │   ├── reservasController.js   # Flujo Click & Collect, reservas y QR
│   │   ├── sucursalesController.js # Sedes físicas e inventario local
│   │   ├── authController.js       # Autenticación y roles
│   │   └── adminController.js      # Métricas ejecutivas y auditoría global
│   ├── routes/
│   │   └── api.js                  # Endpoints RESTful
│   └── server.js                   # Servidor Express y servicio estático
├── public/
│   ├── index.html           # Portal Web Cliente: Catálogo dinámico y Carrito
│   ├── checkout.html        # Finalizar Compra Click & Collect (Mockup Pág 21)
│   ├── vendedor.html        # Panel Vendedor / Cola de Reservas (Mockup Pág 22)
│   ├── admin.html           # Panel Administrador / Inventario Multisede
│   ├── css/
│   │   ├── style.css        # Sistema de diseño LePetit
│   │   ├── checkout.css     # Estilos del checkout
│   │   └── panel.css        # Estilos de dashboards de tienda
│   └── js/
│       ├── api.js           # Cliente HTTP reutilizable
│       ├── cart.js          # Carrito de compras en localStorage
│       ├── catalog.js       # Renderizado interactivo y filtros
│       ├── checkout.js      # Formulario de reserva y generación QR
│       ├── vendedor.js      # Cola de pedidos y flujo de preparación
│       └── admin.js         # KPIs y edición de inventario global
├── .env.example             # Plantilla de variables de entorno
├── .env                     # Variables de configuración local
├── .gitignore               # Exclusiones de Git
├── package.json             # Dependencias npm
└── README.md                # Documentación del proyecto
```

---

## 5. Instrucciones de Instalación y Ejecución

### Requisitos Previos:
- Node.js v18 o superior instalado.
- PostgreSQL (opcional para persistencia física; el sistema cuenta con modo de respaldo inmediato con datos de prueba).

### Pasos:

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Configurar Base de Datos PostgreSQL (opcional):**
   Edita el archivo `.env` con tus credenciales:
   ```env
   PG_USER=postgres
   PG_HOST=localhost
   PG_DATABASE=lepetit_db
   PG_PASSWORD=tu_password
   PG_PORT=5432
   ```
   *Nota: Si tienes PostgreSQL corriendo, crea la base de datos `CREATE DATABASE lepetit_db;` e importa `database/schema.sql` y `database/seed.sql`.*

3. **Iniciar la aplicación:**
   ```bash
   npm start
   ```

4. **Abrir en tu navegador:**
   - 🛍️ **Portal Web Cliente:** [http://localhost:3000](http://localhost:3000)
   - 🛒 **Checkout Click & Collect (Pág 21):** [http://localhost:3000/checkout.html](http://localhost:3000/checkout.html)
   - 👔 **Panel Vendedor / Tienda (Pág 22):** [http://localhost:3000/vendedor.html](http://localhost:3000/vendedor.html)
   - ⚙️ **Panel Administrador:** [http://localhost:3000/admin.html](http://localhost:3000/admin.html)
   - 🔌 **Diagnóstico del Sistema:** [http://localhost:3000/api/status](http://localhost:3000/api/status)

---

## 6. Endpoints de la API REST

| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/status` | Estado del servidor y conexión con PostgreSQL |
| `GET` | `/api/sucursales` | Listado de las 4 sedes de Lima |
| `GET` | `/api/sucursales/:id/stock` | Stock de prendas en una sede |
| `GET` | `/api/prendas` | Catálogo filtrable por categoría, género y búsqueda |
| `GET` | `/api/prendas/:id` | Prenda con desglose de variantes y disponibilidad por sede |
| `GET` | `/api/reservas` | Cola de reservas filtrada por sucursal y estado |
| `POST` | `/api/reservas` | Creación y reserva con validación y descuento atómico de stock |
| `PATCH` | `/api/reservas/:id/estado` | Cambio de estado (`Listo para recojo`, `Entregado`) |
| `GET` | `/api/admin/metricas` | Métricas generales de ventas y pedidos |
| `GET` | `/api/admin/inventario` | Matriz de stock global consolidada |
| `PUT` | `/api/admin/stock` | Ajuste manual de stock por sede |
| `POST` | `/api/admin/prendas` | Registro de nueva prenda con variantes |
