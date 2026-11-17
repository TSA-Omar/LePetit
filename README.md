# LePetit — Sistema de Gestión de Ventas y Click & Collect Omnicanal

[![LePetit CI Pipeline](https://github.com/TSA-Omar/LePetit/actions/workflows/ci.yml/badge.svg)](https://github.com/TSA-Omar/LePetit/actions/workflows/ci.yml)
[![LePetit CD Pipeline](https://github.com/TSA-Omar/LePetit/actions/workflows/cd.yml/badge.svg)](https://github.com/TSA-Omar/LePetit/actions/workflows/cd.yml)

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

- **Frontend:** Interfaz web moderna, interactiva y responsive en JavaScript (ES6+), HTML5 y CSS3 respetando la paleta institucional y los lineamientos de diseño de la marca.
- **Backend:** Servicios API RESTful desarrollados en JavaScript / Node.js con Express, arquitectura por capas (rutas, controladores, modelos y configuración).
- **Base de Datos:** **PostgreSQL** normalizada en Tercera Forma Normal (3FN), con claves foráneas, índices de rendimiento y claves primarias compuestas (`variante_id`, `sucursal_id`) para inventario multi-sede. Incorpora además un adaptador híbrido que permite ejecución en memoria inmediata en caso el motor PostgreSQL local aún no esté iniciado.
- **Control de Versiones:** Git con estrategia de ramificación por módulos funcionales (`main`, `develop`, `feature/modulo-catalogo`, `feature/modulo-sucursales`, `feature/modulo-recojo-tienda`).
- **Integración y Entrega Continua (CI/CD):** Pipelines automatizados con **GitHub Actions** para validación de compilación, ejecución de suite de pruebas unitarias y empaquetado para despliegue en la nube.
- **Gestión de Incidentes:** Seguimiento estructurado mediante **GitHub Issues** con plantillas estandarizadas en formato YAML para reporte de incidencias y solicitudes de nuevas características.

---

## 3. Integración Continua (CI) y Entrega Continua (CD)

El repositorio incorpora flujos de trabajo automatizados definidos en `.github/workflows/`:

### 3.1 Pipeline de Integración Continua (`.github/workflows/ci.yml`)
- **Disparadores (Triggers):** Eventos `push` y `pull_request` dirigidos a las ramas `main` y `develop`.
- **Estrategia Matrix:** Ejecución automatizada en entornos Node.js versiones `18.x` y `20.x` sobre runner Ubuntu (`ubuntu-latest`).
- **Etapas de validación:**
  1. Descarga del código fuente mediante `actions/checkout@v4`.
  2. Aprovisionamiento del runtime con `actions/setup-node@v4` y caché de dependencias npm.
  3. Instalación de paquetes con dependencias fijas (`npm install`).
  4. Ejecución del conjunto de pruebas automatizadas con el ejecutor nativo (`npm test`).
  5. Verificación de compilación del proyecto (`npm run build`).

### 3.2 Pipeline de Entrega Continua (`.github/workflows/cd.yml`)
- **Disparadores:** Activación automática tras la confirmación exitosa de cambios en la rama `main`.
- **Control de Entorno:** Vinculado al entorno productivo `production` en GitHub, con inyección segura de secretos (`DATABASE_URL`, `JWT_SECRET`, tokens de despliegue).
- **Etapas:** Verificación de calidad, empaquetado de artefactos y despliegue a plataforma de hosting en la nube.

Para ejecutar las pruebas localmente:
```bash
npm test
```

---

## 4. Sistema de Seguimiento de Incidentes (Issue Tracking)

La gestión del ciclo de vida de defectos y requerimientos se realiza mediante **GitHub Issues**, empleando plantillas estructuradas ubicadas en `.github/ISSUE_TEMPLATE/`:

- **Reporte de Incidencias (`bug_report.yml`):** Formulario estandarizado para documentar fallas técnicas, captura de módulo afectado, sede física vinculada (Miraflores, Surco, San Miguel, Plaza Norte), pasos detallados de reproducción y nivel de severidad (Alta, Media, Baja).
- **Solicitud de Nuevas Funcionalidades (`feature_request.yml`):** Formulario para proponer mejoras en la experiencia de compra, automatización de entregas o reportería gerencial, requiriendo justificación de negocio e impacto operativo.

---

## 5. Modelo de Base de Datos Relacional (3FN)

El script DDL se ubica en [`database/schema.sql`](database/schema.sql) y los datos iniciales en [`database/seed.sql`](database/seed.sql):

- **`sys_usuarios`:** Usuarios del sistema con roles (`ClienteRegistrado`, `EncargadoTienda`, `Administrador`).
- **`cfg_sucursales`:** Catálogo de las 4 tiendas físicas de Lima con direcciones y horarios.
- **`cat_prendas`:** Maestro de prendas de vestir (SKU, nombre, categoría, precio base, imágenes).
- **`cat_variantes`:** Variantes de color, código hexadecimal, talla y SKU específico.
- **`inv_stock_local`:** Tabla asociativa crítica `(variante_id, sucursal_id)` para el control de stock atómico por tienda.
- **`trx_reservas`:** Cabecera de transacciones Click & Collect con código único (ej: `LP-0248`), QR y estados (`Pendiente de empaque`, `Listo para recojo`, `Entregado`, `Cancelado`).
- **`trx_detalle_reserva`:** Detalle de variantes, cantidades y subtotales asociados a la reserva.

---

## 6. Estructura del Proyecto

```text
Proyecto Lepetit/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.yml       # Plantilla YAML de reporte de incidentes
│   │   └── feature_request.yml  # Plantilla YAML de solicitud de funcionalidades
│   └── workflows/
│       ├── ci.yml               # Pipeline de Integración Continua (Matrix Node 18/20)
│       └── cd.yml               # Pipeline de Entrega Continua a Producción
├── database/
│   ├── schema.sql               # Esquema relacional PostgreSQL (DDL + Índices)
│   └── seed.sql                 # Datos iniciales de sucursales, catálogo e inventario
├── src/
│   ├── config/
│   │   ├── db.js                # Conexión Pool PostgreSQL y adaptador híbrido
│   │   └── settings.js          # Parámetros del sistema
│   ├── controllers/
│   │   ├── catalogoController.js   # Catálogo, filtros y stock por sede
│   │   ├── reservasController.js   # Flujo Click & Collect, reservas y QR
│   │   ├── sucursalesController.js # Sedes físicas e inventario local
│   │   ├── authController.js       # Autenticación y roles de usuario
│   │   └── adminController.js      # Métricas ejecutivas y auditoría
│   ├── routes/
│   │   └── api.js                  # Definición de endpoints RESTful
│   └── server.js                   # Servidor Express y despacho estático
├── public/
│   ├── index.html               # Portal Web Cliente: Catálogo dinámico y Carrito
│   ├── checkout.html            # Finalizar Compra Click & Collect
│   ├── vendedor.html            # Panel Vendedor / Cola de Reservas en Tienda
│   ├── admin.html               # Panel Administrador / Inventario Multisede
│   ├── css/
│   │   ├── style.css            # Sistema de diseño LePetit
│   │   ├── checkout.css         # Estilos del flujo de checkout
│   │   └── panel.css            # Estilos de dashboards administrativos
│   └── js/
│       ├── api.js               # Cliente HTTP reutilizable
│       ├── cart.js              # Carrito de compras local
│       ├── catalog.js           # Renderizado dinámico y filtros
│       ├── checkout.js          # Reserva y generación de código QR
│       ├── vendedor.js          # Cola de pedidos y preparación de empaque
│       └── admin.js             # Métricas y actualización de inventario
├── test/
│   └── app.test.js              # Suite de pruebas automatizadas (Node.js test runner)
├── .env.example                 # Plantilla de variables de entorno
├── .env                         # Variables de configuración local
├── .gitignore                   # Exclusiones de control de versiones
├── package.json                 # Configuración de dependencias y scripts
└── README.md                    # Documentación técnica general
```

---

## 7. Instrucciones de Instalación y Ejecución

### Requisitos Previos:
- Node.js v18 o superior instalado.
- PostgreSQL (opcional para persistencia física; el sistema cuenta con adaptador de respaldo en memoria con datos precargados).

### Pasos:

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Ejecutar suite de pruebas unitarias automatizadas:**
   ```bash
   npm test
   ```

3. **Configurar Base de Datos PostgreSQL (opcional):**
   Crear la base de datos e importar los scripts de `database/`:
   ```bash
   psql -U postgres -c "CREATE DATABASE lepetit_db;"
   psql -U postgres -d lepetit_db -f database/schema.sql
   psql -U postgres -d lepetit_db -f database/seed.sql
   ```
   Configurar las variables de conexión en `.env`:
   ```env
   PG_USER=postgres
   PG_HOST=localhost
   PG_DATABASE=lepetit_db
   PG_PASSWORD=tu_password
   PG_PORT=5432
   ```

4. **Iniciar la aplicación:**
   ```bash
   npm start
   ```

5. **Acceso a interfaces:**
   - **Portal Web Cliente:** [http://localhost:3000](http://localhost:3000)
   - **Checkout Click & Collect:** [http://localhost:3000/checkout.html](http://localhost:3000/checkout.html)
   - **Panel Vendedor / Tienda:** [http://localhost:3000/vendedor.html](http://localhost:3000/vendedor.html)
   - **Panel Administrador:** [http://localhost:3000/admin.html](http://localhost:3000/admin.html)
   - **Diagnóstico del Sistema (API):** [http://localhost:3000/api/status](http://localhost:3000/api/status)

---

## 8. Endpoints de la API REST

| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/status` | Estado del servidor y conexión con PostgreSQL |
| `GET` | `/api/sucursales` | Listado de las 4 sedes de Lima |
| `GET` | `/api/sucursales/:id/stock` | Stock de prendas en una sede física |
| `GET` | `/api/prendas` | Catálogo filtrable por categoría, género y búsqueda |
| `GET` | `/api/prendas/:id` | Prenda con desglose de variantes y disponibilidad por sede |
| `GET` | `/api/reservas` | Cola de reservas filtrada por sucursal y estado |
| `POST` | `/api/reservas` | Creación y reserva con validación y descuento atómico de stock |
| `PATCH` | `/api/reservas/:id/estado` | Cambio de estado (`Listo para recojo`, `Entregado`) |
| `GET` | `/api/admin/metricas` | Métricas ejecutivas consolidadas |
| `GET` | `/api/admin/inventario` | Matriz de stock global por sede y variante |
| `PUT` | `/api/admin/stock` | Ajuste manual de stock por sede física |
| `POST` | `/api/admin/prendas` | Registro de nueva prenda con variantes |
