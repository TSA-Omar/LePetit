const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
const config = require('./settings');

let pool = null;
let isPgConnected = false;

// Almacenamiento local en memoria de respaldo si PostgreSQL no está disponible localmente
const mockDatabase = {
    sucursales: [
        { id: 1, nombre: 'LePetit - Miraflores', distrito: 'Miraflores', direccion: 'Av. Larco 435, Miraflores', horario: 'Lunes a Sábado 10:00 - 20:00, Dom 11:00 - 18:00', telefono: '(01) 445-8921', email: 'miraflores@lepetit.pe', es_sede_principal: true, activo: true },
        { id: 2, nombre: 'LePetit - Surco', distrito: 'Santiago de Surco', direccion: 'Av. Primavera 620, Chacarilla', horario: 'Lunes a Sábado 10:00 - 20:00', telefono: '(01) 372-5510', email: 'surco@lepetit.pe', es_sede_principal: false, activo: true },
        { id: 3, nombre: 'LePetit - San Miguel', distrito: 'San Miguel', direccion: 'Av. La Marina 2000, C.C. Plaza San Miguel', horario: 'Lunes a Domingo 10:00 - 21:00', telefono: '(01) 566-4432', email: 'sanmiguel@lepetit.pe', es_sede_principal: false, activo: true },
        { id: 4, nombre: 'LePetit - Plaza Norte', distrito: 'Independencia', direccion: 'Av. Alfredo Mendiola 1400, C.C. Plaza Norte', horario: 'Lunes a Domingo 10:00 - 22:00', telefono: '(01) 533-8890', email: 'plazanorte@lepetit.pe', es_sede_principal: false, activo: true }
    ],
    usuarios: [
        { id: 1, nombre: 'Omar Tito Salinas', correo: 'admin@lepetit.pe', password: 'admin123', rol: 'Administrador', dni: '45892147', telefono: '998877665', direccion: 'Av. Conquistadores 650, San Isidro', turno: 'Completo', sucursal_asignada_id: 1, nivel_acceso: 3 },
        { id: 2, nombre: 'Ana Martínez', correo: 'vendedor.miraflores@lepetit.pe', password: 'vendedor123', rol: 'EncargadoTienda', dni: '72314589', telefono: '987654321', direccion: 'Calle Schell 340, Miraflores', turno: 'Turno Mañana', sucursal_asignada_id: 1, nivel_acceso: 2 },
        { id: 3, nombre: 'Claudio Mendoza', correo: 'vendedor.surco@lepetit.pe', password: 'vendedor123', rol: 'EncargadoTienda', dni: '71029384', telefono: '981234567', direccion: 'Av. Caminos del Inca 120, Surco', turno: 'Turno Tarde', sucursal_asignada_id: 2, nivel_acceso: 2 },
        { id: 4, nombre: 'Valentina Rojas', correo: 'valentina.rojas@gmail.com', password: 'cliente123', rol: 'ClienteRegistrado', dni: '74561230', telefono: '955443322', direccion: 'Calle Los Sauces 142, Dpto 301, San Borja', nivel_acceso: 1 }
    ],
    prendas: [
        { id: 1, sku: 'BLZ-LINO-01', nombre: 'Blazer de lino Alma', descripcion: 'Blazer confeccionado en 100% lino de alta calidad con solapa clásica y botones carey. Corte semi entallado.', categoria: 'Mujer', genero: 'Femenino', precio_base: 249.00, imagen_url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600&auto=format&fit=crop&q=80', destacado: true },
        { id: 2, sku: 'TOP-PNT-02', nombre: 'Top de punto Olivia', descripcion: 'Top tejido en suave punto acanalado con cuello halter favorecedor. Versátil y combinable.', categoria: 'Mujer', genero: 'Femenino', precio_base: 119.00, imagen_url: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=600&auto=format&fit=crop&q=80', destacado: true },
        { id: 3, sku: 'PNT-SST-03', nombre: 'Pantalón sastre Milano', descripcion: 'Pantalón formal con pretina cruzada, pinzas frontales y pernera recta. Confeccionado en tela bi-stretch.', categoria: 'Mujer', genero: 'Femenino', precio_base: 189.00, imagen_url: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=600&auto=format&fit=crop&q=80', destacado: true },
        { id: 4, sku: 'VES-MIDI-04', nombre: 'Vestido midi floreado', descripcion: 'Vestido de corte campana en chifón estampado botánico, con escote en V y forro completo.', categoria: 'Mujer', genero: 'Femenino', precio_base: 159.00, imagen_url: 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=600&auto=format&fit=crop&q=80', destacado: true },
        { id: 5, sku: 'CAM-OXF-05', nombre: 'Camisa Oxford Clásica', descripcion: 'Camisa masculina de algodón Oxford premium de hilo fino teñido. Calce regular.', categoria: 'Hombre', genero: 'Masculino', precio_base: 129.00, imagen_url: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=600&auto=format&fit=crop&q=80', destacado: true },
        { id: 6, sku: 'POL-PIMA-06', nombre: 'Polo de algodón Pima recto', descripcion: 'Polo básico con 100% algodón Pima peruano certificado. Suavidad extrema.', categoria: 'Hombre', genero: 'Masculino', precio_base: 79.00, imagen_url: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=600&auto=format&fit=crop&q=80', destacado: false },
        { id: 7, sku: 'CRD-PNT-07', nombre: 'Cardigan de punto suave', descripcion: 'Chaqueta de punto abotonada con textura perlada y corte relajado.', categoria: 'Mujer', genero: 'Femenino', precio_base: 169.00, imagen_url: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=600&auto=format&fit=crop&q=80', destacado: false },
        { id: 8, sku: 'CSK-DNM-08', nombre: 'Casaca de denim vintage', descripcion: 'Chaqueta vaquera oversize con lavado stone wash auténtico.', categoria: 'Hombre', genero: 'Masculino', precio_base: 219.00, imagen_url: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600&auto=format&fit=crop&q=80', destacado: true },
        { id: 9, sku: 'FLD-SAT-09', nombre: 'Falda plisada de satén', descripcion: 'Falda de largo midi con acabado satinado brillante y cintura elasticada.', categoria: 'Mujer', genero: 'Femenino', precio_base: 139.00, imagen_url: 'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?w=600&auto=format&fit=crop&q=80', destacado: false },
        { id: 10, sku: 'ZAP-CUER-10', nombre: 'Zapatillas urbanas de cuero', descripcion: 'Calzado urbano unisex en cuero vacuno blanco con suela cosida.', categoria: 'Calzado', genero: 'Unisex', precio_base: 289.00, imagen_url: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600&auto=format&fit=crop&q=80', destacado: true }
    ],
    variantes: [
        { id: 1, prenda_id: 1, sku_variante: 'BLZ-LINO-01-MAR-S', color: 'Marfil', codigo_hex_color: '#f5f5dc', talla: 'S', precio_adicional: 0 },
        { id: 2, prenda_id: 1, sku_variante: 'BLZ-LINO-01-MAR-M', color: 'Marfil', codigo_hex_color: '#f5f5dc', talla: 'M', precio_adicional: 0 },
        { id: 3, prenda_id: 1, sku_variante: 'BLZ-LINO-01-MAR-L', color: 'Marfil', codigo_hex_color: '#f5f5dc', talla: 'L', precio_adicional: 0 },
        { id: 4, prenda_id: 1, sku_variante: 'BLZ-LINO-01-NEG-M', color: 'Negro', codigo_hex_color: '#1a1a1a', talla: 'M', precio_adicional: 0 },
        { id: 5, prenda_id: 2, sku_variante: 'TOP-PNT-02-TER-S', color: 'Terracota', codigo_hex_color: '#c85a32', talla: 'S', precio_adicional: 0 },
        { id: 6, prenda_id: 2, sku_variante: 'TOP-PNT-02-TER-M', color: 'Terracota', codigo_hex_color: '#c85a32', talla: 'M', precio_adicional: 0 },
        { id: 7, prenda_id: 2, sku_variante: 'TOP-PNT-02-BLA-S', color: 'Blanco', codigo_hex_color: '#ffffff', talla: 'S', precio_adicional: 0 },
        { id: 8, prenda_id: 3, sku_variante: 'PNT-SST-03-BEI-S', color: 'Beige', codigo_hex_color: '#d2b48c', talla: 'S', precio_adicional: 0 },
        { id: 9, prenda_id: 3, sku_variante: 'PNT-SST-03-BEI-M', color: 'Beige', codigo_hex_color: '#d2b48c', talla: 'M', precio_adicional: 0 },
        { id: 10, prenda_id: 3, sku_variante: 'PNT-SST-03-NEG-M', color: 'Negro', codigo_hex_color: '#1a1a1a', talla: 'M', precio_adicional: 0 },
        { id: 11, prenda_id: 4, sku_variante: 'VES-MIDI-04-FLO-S', color: 'Floral Azul', codigo_hex_color: '#4169e1', talla: 'S', precio_adicional: 0 },
        { id: 12, prenda_id: 4, sku_variante: 'VES-MIDI-04-FLO-M', color: 'Floral Azul', codigo_hex_color: '#4169e1', talla: 'M', precio_adicional: 0 },
        { id: 13, prenda_id: 5, sku_variante: 'CAM-OXF-05-CEL-M', color: 'Celeste', codigo_hex_color: '#87ceeb', talla: 'M', precio_adicional: 0 },
        { id: 14, prenda_id: 5, sku_variante: 'CAM-OXF-05-CEL-L', color: 'Celeste', codigo_hex_color: '#87ceeb', talla: 'L', precio_adicional: 0 },
        { id: 15, prenda_id: 5, sku_variante: 'CAM-OXF-05-BLA-M', color: 'Blanco', codigo_hex_color: '#ffffff', talla: 'M', precio_adicional: 0 },
        { id: 16, prenda_id: 6, sku_variante: 'POL-PIMA-06-NEG-M', color: 'Negro', codigo_hex_color: '#1a1a1a', talla: 'M', precio_adicional: 0 },
        { id: 17, prenda_id: 6, sku_variante: 'POL-PIMA-06-BLA-M', color: 'Blanco', codigo_hex_color: '#ffffff', talla: 'M', precio_adicional: 0 },
        { id: 18, prenda_id: 6, sku_variante: 'POL-PIMA-06-BLA-L', color: 'Blanco', codigo_hex_color: '#ffffff', talla: 'L', precio_adicional: 0 },
        { id: 19, prenda_id: 7, sku_variante: 'CRD-PNT-07-CRE-M', color: 'Crema', codigo_hex_color: '#fffdd0', talla: 'M', precio_adicional: 0 },
        { id: 20, prenda_id: 8, sku_variante: 'CSK-DNM-08-AZU-M', color: 'Azul Denim', codigo_hex_color: '#2e4482', talla: 'M', precio_adicional: 0 },
        { id: 21, prenda_id: 8, sku_variante: 'CSK-DNM-08-AZU-L', color: 'Azul Denim', codigo_hex_color: '#2e4482', talla: 'L', precio_adicional: 0 },
        { id: 22, prenda_id: 9, sku_variante: 'FLD-SAT-09-VER-S', color: 'Verde Oliva', codigo_hex_color: '#556b2f', talla: 'S', precio_adicional: 0 },
        { id: 23, prenda_id: 10, sku_variante: 'ZAP-CUER-10-BLA-39', color: 'Blanco Puro', codigo_hex_color: '#ffffff', talla: '39', precio_adicional: 0 },
        { id: 24, prenda_id: 10, sku_variante: 'ZAP-CUER-10-BLA-41', color: 'Blanco Puro', codigo_hex_color: '#ffffff', talla: '41', precio_adicional: 0 }
    ],
    stock: [
        { variante_id: 1, sucursal_id: 1, cantidad_disponible: 8, stock_minimo: 2 },
        { variante_id: 1, sucursal_id: 2, cantidad_disponible: 4, stock_minimo: 2 },
        { variante_id: 1, sucursal_id: 3, cantidad_disponible: 5, stock_minimo: 2 },
        { variante_id: 1, sucursal_id: 4, cantidad_disponible: 3, stock_minimo: 2 },
        { variante_id: 2, sucursal_id: 1, cantidad_disponible: 12, stock_minimo: 3 },
        { variante_id: 2, sucursal_id: 2, cantidad_disponible: 7, stock_minimo: 2 },
        { variante_id: 2, sucursal_id: 3, cantidad_disponible: 6, stock_minimo: 2 },
        { variante_id: 2, sucursal_id: 4, cantidad_disponible: 0, stock_minimo: 2 },
        { variante_id: 5, sucursal_id: 1, cantidad_disponible: 15, stock_minimo: 3 },
        { variante_id: 6, sucursal_id: 1, cantidad_disponible: 14, stock_minimo: 3 },
        { variante_id: 8, sucursal_id: 1, cantidad_disponible: 7, stock_minimo: 2 },
        { variante_id: 9, sucursal_id: 1, cantidad_disponible: 9, stock_minimo: 2 },
        { variante_id: 13, sucursal_id: 1, cantidad_disponible: 14, stock_minimo: 3 },
        { variante_id: 16, sucursal_id: 1, cantidad_disponible: 20, stock_minimo: 5 }
    ],
    reservas: [
        {
            id: 1,
            codigo_reserva: 'LP-0248',
            cliente_id: null,
            cliente_nombre: 'Lucía',
            cliente_apellidos: 'Fernández Ruiz',
            cliente_correo: 'lucia.fernandez@gmail.com',
            cliente_dni: '72819201',
            cliente_telefono: '987112233',
            sucursal_recojo_id: 1,
            metodo_entrega: 'Click & Collect',
            metodo_pago: 'Online',
            estado_reserva: 'Pendiente de empaque',
            subtotal: 438.00,
            descuento: 0.00,
            costo_envio: 0.00,
            total: 438.00,
            codigo_qr: 'QR-LP-0248-MIRAFLORES',
            notas_entrega: 'Recogerá en horario de tarde',
            fecha_reserva: new Date(Date.now() - 2 * 3600000).toISOString(),
            items: [
                { id: 1, variante_id: 2, nombre_prenda: 'Blazer de lino Alma', color: 'Marfil', talla: 'M', cantidad: 1, precio_unitario: 249.00, subtotal: 249.00 },
                { id: 2, variante_id: 9, nombre_prenda: 'Pantalón sastre Milano', color: 'Beige', talla: 'M', cantidad: 1, precio_unitario: 189.00, subtotal: 189.00 }
            ]
        },
        {
            id: 2,
            codigo_reserva: 'LP-0247',
            cliente_id: 5,
            cliente_nombre: 'Carlos',
            cliente_apellidos: 'Mendoza Alba',
            cliente_correo: 'carlos.mendoza@gmail.com',
            cliente_dni: '73829104',
            cliente_telefono: '944332211',
            sucursal_recojo_id: 1,
            metodo_entrega: 'Click & Collect',
            metodo_pago: 'Online',
            estado_reserva: 'Pendiente de empaque',
            subtotal: 129.00,
            descuento: 0.00,
            costo_envio: 0.00,
            total: 129.00,
            codigo_qr: 'QR-LP-0247-MIRAFLORES',
            notas_entrega: 'Empacar para regalo',
            fecha_reserva: new Date(Date.now() - 3 * 3600000).toISOString(),
            items: [
                { id: 3, variante_id: 13, nombre_prenda: 'Camisa Oxford Clásica', color: 'Celeste', talla: 'M', cantidad: 1, precio_unitario: 129.00, subtotal: 129.00 }
            ]
        },
        {
            id: 3,
            codigo_reserva: 'LP-0246',
            cliente_id: 4,
            cliente_nombre: 'Valentina',
            cliente_apellidos: 'Rojas',
            cliente_correo: 'valentina.rojas@gmail.com',
            cliente_dni: '74561230',
            cliente_telefono: '955443322',
            sucursal_recojo_id: 1,
            metodo_entrega: 'Click & Collect',
            metodo_pago: 'Online',
            estado_reserva: 'Listo para recojo',
            subtotal: 159.00,
            descuento: 0.00,
            costo_envio: 0.00,
            total: 159.00,
            codigo_qr: 'QR-LP-0246-MIRAFLORES',
            notas_entrega: 'Notificado al cliente',
            fecha_reserva: new Date(Date.now() - 5 * 3600000).toISOString(),
            items: [
                { id: 4, variante_id: 12, nombre_prenda: 'Vestido midi floreado', color: 'Floral Azul', talla: 'M', cantidad: 1, precio_unitario: 159.00, subtotal: 159.00 }
            ]
        },
        {
            id: 4,
            codigo_reserva: 'LP-0245',
            cliente_id: null,
            cliente_nombre: 'Diego',
            cliente_apellidos: 'Ramírez Castro',
            cliente_correo: 'diego.ramirez@hotmail.com',
            cliente_dni: '70918273',
            cliente_telefono: '981992288',
            sucursal_recojo_id: 1,
            metodo_entrega: 'Click & Collect',
            metodo_pago: 'Online',
            estado_reserva: 'Pendiente de empaque',
            subtotal: 79.00,
            descuento: 0.00,
            costo_envio: 0.00,
            total: 79.00,
            codigo_qr: 'QR-LP-0245-MIRAFLORES',
            notas_entrega: '',
            fecha_reserva: new Date(Date.now() - 6 * 3600000).toISOString(),
            items: [
                { id: 5, variante_id: 16, nombre_prenda: 'Polo de algodón Pima recto', color: 'Negro', talla: 'M', cantidad: 1, precio_unitario: 79.00, subtotal: 79.00 }
            ]
        },
        {
            id: 5,
            codigo_reserva: 'LP-0244',
            cliente_id: null,
            cliente_nombre: 'Camila',
            cliente_apellidos: 'Rojas Bellido',
            cliente_correo: 'camila.rojas@outlook.com',
            cliente_dni: '76543219',
            cliente_telefono: '977665544',
            sucursal_recojo_id: 1,
            metodo_entrega: 'Click & Collect',
            metodo_pago: 'Online',
            estado_reserva: 'Listo para recojo',
            subtotal: 169.00,
            descuento: 0.00,
            costo_envio: 0.00,
            total: 169.00,
            codigo_qr: 'QR-LP-0244-MIRAFLORES',
            notas_entrega: '',
            fecha_reserva: new Date(Date.now() - 7 * 3600000).toISOString(),
            items: [
                { id: 6, variante_id: 19, nombre_prenda: 'Cardigan de punto suave', color: 'Crema', talla: 'M', cantidad: 1, precio_unitario: 169.00, subtotal: 169.00 }
            ]
        },
        {
            id: 6,
            codigo_reserva: 'LP-0243',
            cliente_id: null,
            cliente_nombre: 'Andrés',
            cliente_apellidos: 'Silva Prado',
            cliente_correo: 'andres.silva@yahoo.com',
            cliente_dni: '71239847',
            cliente_telefono: '966554433',
            sucursal_recojo_id: 1,
            metodo_entrega: 'Click & Collect',
            metodo_pago: 'Online',
            estado_reserva: 'Pendiente de empaque',
            subtotal: 219.00,
            descuento: 0.00,
            costo_envio: 0.00,
            total: 219.00,
            codigo_qr: 'QR-LP-0243-MIRAFLORES',
            notas_entrega: '',
            fecha_reserva: new Date(Date.now() - 8 * 3600000).toISOString(),
            items: [
                { id: 7, variante_id: 20, nombre_prenda: 'Casaca de denim vintage', color: 'Azul Denim', talla: 'M', cantidad: 1, precio_unitario: 219.00, subtotal: 219.00 }
            ]
        },
        {
            id: 7,
            codigo_reserva: 'LP-0242',
            cliente_id: null,
            cliente_nombre: 'Sofía',
            cliente_apellidos: 'Herrera Montes',
            cliente_correo: 'sofia.herrera@gmail.com',
            cliente_dni: '75618290',
            cliente_telefono: '933221100',
            sucursal_recojo_id: 1,
            metodo_entrega: 'Click & Collect',
            metodo_pago: 'Online',
            estado_reserva: 'Listo para recojo',
            subtotal: 218.00,
            descuento: 0.00,
            costo_envio: 0.00,
            total: 218.00,
            codigo_qr: 'QR-LP-0242-MIRAFLORES',
            notas_entrega: '',
            fecha_reserva: new Date(Date.now() - 9 * 3600000).toISOString(),
            items: [
                { id: 8, variante_id: 22, nombre_prenda: 'Falda plisada de satén', color: 'Verde Oliva', talla: 'S', cantidad: 1, precio_unitario: 139.00, subtotal: 139.00 },
                { id: 9, variante_id: 17, nombre_prenda: 'Polo de algodón Pima recto', color: 'Blanco', talla: 'M', cantidad: 1, precio_unitario: 79.00, subtotal: 79.00 }
            ]
        },
        {
            id: 8,
            codigo_reserva: 'LP-0241',
            cliente_id: null,
            cliente_nombre: 'Mariela',
            cliente_apellidos: 'Cesti Vargas',
            cliente_correo: 'mariela.cesti@gmail.com',
            cliente_dni: '74321980',
            cliente_telefono: '922110099',
            sucursal_recojo_id: 1,
            metodo_entrega: 'Click & Collect',
            metodo_pago: 'Online',
            estado_reserva: 'Pendiente de empaque',
            subtotal: 149.00,
            descuento: 0.00,
            costo_envio: 0.00,
            total: 149.00,
            codigo_qr: 'QR-LP-0241-MIRAFLORES',
            notas_entrega: '',
            fecha_reserva: new Date(Date.now() - 10 * 3600000).toISOString(),
            items: [
                { id: 10, variante_id: 1, nombre_prenda: 'Chompa de cuello alto', color: 'Marfil', talla: 'S', cantidad: 1, precio_unitario: 149.00, subtotal: 149.00 }
            ]
        },
        {
            id: 9,
            codigo_reserva: 'LP-0239',
            cliente_id: 4,
            cliente_nombre: 'Valentina',
            cliente_apellidos: 'Rojas',
            cliente_correo: 'valentina.rojas@gmail.com',
            cliente_dni: '74561230',
            cliente_telefono: '955443322',
            sucursal_recojo_id: 1,
            metodo_entrega: 'Click & Collect',
            metodo_pago: 'Online',
            estado_reserva: 'Entregado',
            subtotal: 368.00,
            descuento: 0.00,
            costo_envio: 0.00,
            total: 368.00,
            codigo_qr: 'QR-LP-0239-MIRAFLORES',
            notas_entrega: 'Entregado con DNI verificado en counter',
            fecha_reserva: new Date(Date.now() - 24 * 3600000).toISOString(),
            items: [
                { id: 11, variante_id: 2, nombre_prenda: 'Blazer de lino Alma', color: 'Marfil', talla: 'M', cantidad: 1, precio_unitario: 249.00, subtotal: 249.00 },
                { id: 12, variante_id: 6, nombre_prenda: 'Top de punto Olivia', color: 'Terracota', talla: 'M', cantidad: 1, precio_unitario: 119.00, subtotal: 119.00 }
            ]
        },
        {
            id: 10,
            codigo_reserva: 'LP-0250',
            cliente_id: null,
            cliente_nombre: 'Fernando',
            cliente_apellidos: 'Quispe Morales',
            cliente_correo: 'fernando.quispe@gmail.com',
            cliente_dni: '74128930',
            cliente_telefono: '988776655',
            sucursal_recojo_id: 2,
            metodo_entrega: 'Click & Collect',
            metodo_pago: 'Yape/Plin',
            estado_reserva: 'Pendiente de empaque',
            subtotal: 249.00,
            descuento: 0.00,
            costo_envio: 0.00,
            total: 249.00,
            codigo_qr: 'QR-LP-0250-SURCO',
            notas_entrega: 'Retiro en sede Surco - Chacarilla',
            fecha_reserva: new Date(Date.now() - 1 * 3600000).toISOString(),
            items: [
                { id: 13, variante_id: 1, nombre_prenda: 'Blazer de lino Alma', color: 'Marfil', talla: 'S', cantidad: 1, precio_unitario: 249.00, subtotal: 249.00 }
            ]
        },
        {
            id: 11,
            codigo_reserva: 'LP-0251',
            cliente_id: null,
            cliente_nombre: 'Gabriela',
            cliente_apellidos: 'Vega Salas',
            cliente_correo: 'gabriela.vega@gmail.com',
            cliente_dni: '75239814',
            cliente_telefono: '966442211',
            sucursal_recojo_id: 2,
            metodo_entrega: 'Click & Collect',
            metodo_pago: 'Online',
            estado_reserva: 'Listo para recojo',
            subtotal: 189.00,
            descuento: 0.00,
            costo_envio: 0.00,
            total: 189.00,
            codigo_qr: 'QR-LP-0251-SURCO',
            notas_entrega: 'Listo en counter Surco',
            fecha_reserva: new Date(Date.now() - 4 * 3600000).toISOString(),
            items: [
                { id: 14, variante_id: 9, nombre_prenda: 'Pantalón sastre Milano', color: 'Beige', talla: 'M', cantidad: 1, precio_unitario: 189.00, subtotal: 189.00 }
            ]
        }
    ]
};

// Inicializar conexión con PostgreSQL
async function initDatabase() {
    try {
        pool = new Pool(config.DB);
        const res = await pool.query('SELECT NOW()');
        isPgConnected = true;
        console.log(`[PostgreSQL] Conectado exitosamente a ${config.DB.database} en ${config.DB.host}:${config.DB.port} (${res.rows[0].now})`);
        
        // Ejecutar esquema si no existen tablas
        const tableCheck = await pool.query("SELECT to_regclass('public.trx_reservas') as exists;");
        if (!tableCheck.rows[0].exists) {
            console.log('[PostgreSQL] Creando tablas desde schema.sql...');
            const schemaSql = fs.readFileSync(path.join(__dirname, '../../database/schema.sql'), 'utf-8');
            await pool.query(schemaSql);
            console.log('[PostgreSQL] Cargando datos iniciales desde seed.sql...');
            const seedSql = fs.readFileSync(path.join(__dirname, '../../database/seed.sql'), 'utf-8');
            await pool.query(seedSql);
            console.log('[PostgreSQL] Base de datos inicializada correctamente.');
        }
    } catch (err) {
        isPgConnected = false;
        console.warn(`[Base de Datos] No se pudo conectar a PostgreSQL (${err.message}).`);
        console.warn(`[Base de Datos] Modo de Respaldo Híbrido Activo: Operando con el Repositorio LePetit en memoria con todas las funcionalidades de Click & Collect.`);
        console.warn(`[Base de Datos] Para conectar tu PostgreSQL: edita el archivo .env con tus credenciales de PostgreSQL y reinicia.`);
    }
}

// Ejecutor unificado de consultas SQL
async function query(text, params) {
    if (isPgConnected && pool) {
        return await pool.query(text, params);
    }
    // Si no hay PostgreSQL activo, mockDatabase maneja las operaciones en los controladores
    throw new Error('POSTGRESQL_OFFLINE');
}

module.exports = {
    initDatabase,
    query,
    getClient: () => pool ? pool.connect() : null,
    getPool: () => pool,
    isPgConnected: () => isPgConnected,
    getMockDB: () => mockDatabase
};
