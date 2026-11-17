const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const { app } = require('../src/server');

let server;
let baseUrl;

test.before(async () => {
    // Iniciar servidor en puerto efímero para pruebas
    await new Promise((resolve) => {
        server = app.listen(0, () => {
            const port = server.address().port;
            baseUrl = `http://localhost:${port}`;
            resolve();
        });
    });
});

test.after(async () => {
    if (server) {
        await new Promise((resolve) => server.close(resolve));
    }
});

test('1. Endpoint /api/status responde 200 y reporta salud del sistema', async () => {
    const res = await fetch(`${baseUrl}/api/status`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.app, 'LePetit Sistema de Ventas');
    assert.ok(data.db_postgresql);
});

test('2. Endpoint /api/sucursales lista las 4 sedes de Lima', async () => {
    const res = await fetch(`${baseUrl}/api/sucursales`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(Array.isArray(data.data));
    assert.ok(data.data.length >= 4, 'Deben existir al menos 4 sucursales');
    const nombres = data.data.map(s => s.nombre);
    assert.ok(nombres.some(n => n.includes('Miraflores')));
});

test('3. Endpoint /api/prendas retorna catálogo de moda con variantes', async () => {
    const res = await fetch(`${baseUrl}/api/prendas`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(data.data.length > 0);
    const primera = data.data[0];
    assert.ok(primera.nombre);
    assert.ok(primera.precio_base);
});

test('4. Seguridad RBAC: Acceso no autenticado a /api/reservas debe retornar 401', async () => {
    const res = await fetch(`${baseUrl}/api/reservas`);
    assert.strictEqual(res.status, 401);
    const data = await res.json();
    assert.strictEqual(data.success, false);
    assert.strictEqual(data.code, 'UNAUTHORIZED');
});

test('5. Autenticación y control de roles: Login cliente y rechazo a panel admin (403)', async () => {
    // Login como cliente
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo: 'valentina.rojas@gmail.com', password: 'cliente123' })
    });
    assert.strictEqual(loginRes.status, 200);
    const loginData = await loginRes.json();
    assert.strictEqual(loginData.success, true);
    assert.ok(loginData.token);
    assert.strictEqual(loginData.usuario.rol, 'ClienteRegistrado');

    // Intentar acceder a métricas de administración con token de cliente
    const adminRes = await fetch(`${baseUrl}/api/admin/metricas`, {
        headers: { 'Authorization': `Bearer ${loginData.token}` }
    });
    assert.strictEqual(adminRes.status, 403);
    const adminData = await adminRes.json();
    assert.strictEqual(adminData.code, 'FORBIDDEN');
});

test('6. Transacción Click & Collect: Creación y registro de reserva', async () => {
    const reservaPayload = {
        cliente_nombre: 'Mariana',
        cliente_apellidos: 'Castro',
        cliente_correo: 'mariana.castro@gmail.com',
        cliente_dni: '78912345',
        cliente_telefono: '912345678',
        sucursal_recojo_id: 1,
        metodo_pago: 'Online',
        items: [
            {
                variante_id: 1,
                nombre: 'Blazer de lino Alma',
                color: 'Marfil',
                talla: 'S',
                precio_unitario: 249.00,
                cantidad: 1
            }
        ]
    };

    const res = await fetch(`${baseUrl}/api/reservas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reservaPayload)
    });

    assert.strictEqual(res.status, 201);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.ok(data.data.codigo_reserva.startsWith('LP-'));
});
