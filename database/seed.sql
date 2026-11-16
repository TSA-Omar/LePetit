-- ====================================================================
-- SEED DATA - LEPETIT MODA & RETAIL S.A.C.
-- Carga de datos iniciales para demostración y evaluación académica
-- ====================================================================

-- 1. SUCURSALES ESTRATÉGICAS EN LIMA (4 Sedes según informe)
INSERT INTO cfg_sucursales (id, nombre, distrito, direccion, horario, telefono, email, es_sede_principal) VALUES
(1, 'LePetit - Miraflores', 'Miraflores', 'Av. Larco 435, Miraflores', 'Lunes a Sábado 10:00 - 20:00, Dom 11:00 - 18:00', '(01) 445-8921', 'miraflores@lepetit.pe', TRUE),
(2, 'LePetit - Surco', 'Santiago de Surco', 'Av. Primavera 620, Chacarilla', 'Lunes a Sábado 10:00 - 20:00', '(01) 372-5510', 'surco@lepetit.pe', FALSE),
(3, 'LePetit - San Miguel', 'San Miguel', 'Av. La Marina 2000, C.C. Plaza San Miguel', 'Lunes a Domingo 10:00 - 21:00', '(01) 566-4432', 'sanmiguel@lepetit.pe', FALSE),
(4, 'LePetit - Plaza Norte', 'Independencia', 'Av. Alfredo Mendiola 1400, C.C. Plaza Norte', 'Lunes a Domingo 10:00 - 22:00', '(01) 533-8890', 'plazanorte@lepetit.pe', FALSE)
ON CONFLICT (id) DO NOTHING;

-- 2. USUARIOS DEL SISTEMA (Roles: Admin, Vendedor/Encargado, Cliente)
INSERT INTO sys_usuarios (id, nombre, correo, password, rol, dni, telefono, direccion, turno, sucursal_asignada_id, nivel_acceso) VALUES
(1, 'Omar Tito Salinas', 'admin@lepetit.pe', 'admin123', 'Administrador', '45892147', '998877665', 'Av. Conquistadores 650, San Isidro', 'Completo', 1, 3),
(2, 'Ana Martínez', 'vendedor.miraflores@lepetit.pe', 'vendedor123', 'EncargadoTienda', '72314589', '987654321', 'Calle Schell 340, Miraflores', 'Turno Mañana', 1, 2),
(3, 'Claudio Mendoza', 'vendedor.surco@lepetit.pe', 'vendedor123', 'EncargadoTienda', '71029384', '981234567', 'Av. Caminos del Inca 120, Surco', 'Turno Tarde', 2, 2),
(4, 'Valentina Rojas', 'valentina.rojas@gmail.com', 'cliente123', 'ClienteRegistrado', '74561230', '955443322', 'Calle Los Sauces 142, Dpto 301, San Borja', NULL, NULL, 1),
(5, 'Carlos Mendoza', 'carlos.mendoza@gmail.com', 'cliente123', 'ClienteRegistrado', '73829104', '944332211', 'Av. Benavides 2210, Miraflores', NULL, NULL, 1)
ON CONFLICT (id) DO NOTHING;

-- 3. CATÁLOGO DE PRENDAS DE VESTIR Y MODA
INSERT INTO cat_prendas (id, sku, nombre, descripcion, categoria, genero, precio_base, imagen_url, destacado) VALUES
(1, 'BLZ-LINO-01', 'Blazer de lino Alma', 'Blazer confeccionado en 100% lino de alta calidad con solapa clásica y botones carey. Corte semi entallado ideal para media estación y outfits profesionales.', 'Mujer', 'Femenino', 249.00, 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600&auto=format&fit=crop&q=80', TRUE),
(2, 'TOP-PNT-02', 'Top de punto Olivia', 'Top tejido en suave punto acanalado con cuello halter favorecedor. Versátil y combinable con blazers y faldas de tiro alto.', 'Mujer', 'Femenino', 119.00, 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=600&auto=format&fit=crop&q=80', TRUE),
(3, 'PNT-SST-03', 'Pantalón sastre Milano', 'Pantalón formal con pretina cruzada, pinzas frontales y pernera recta. Confeccionado en tela bi-stretch suave al tacto y antiarrugas.', 'Mujer', 'Femenino', 189.00, 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=600&auto=format&fit=crop&q=80', TRUE),
(4, 'VES-MIDI-04', 'Vestido midi floreado', 'Vestido de corte campana en chifón estampado botánico, con escote en V y forro completo. Ideal para eventos de fin de semana.', 'Mujer', 'Femenino', 159.00, 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=600&auto=format&fit=crop&q=80', TRUE),
(5, 'CAM-OXF-05', 'Camisa Oxford Clásica', 'Camisa masculina de algodón Oxford premium de hilo fino teñido. Cuello con botones ocultos y calce regular cómodo para el día a día.', 'Hombre', 'Masculino', 129.00, 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=600&auto=format&fit=crop&q=80', TRUE),
(6, 'POL-PIMA-06', 'Polo de algodón Pima recto', 'Polo básico confeccionado con 100% algodón Pima peruano certificado. Suavidad extrema y caída regular.', 'Hombre', 'Masculino', 79.00, 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=600&auto=format&fit=crop&q=80', FALSE),
(7, 'CRD-PNT-07', 'Cardigan de punto suave', 'Chaqueta de punto abotonada con textura perlada y corte relajado. Abrigo ligero y confortable.', 'Mujer', 'Femenino', 169.00, 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=600&auto=format&fit=crop&q=80', FALSE),
(8, 'CSK-DNM-08', 'Casaca de denim vintage', 'Chaqueta vaquera oversize con lavado stone wash auténtico, bolsillos frontales con solapa y botones metálicos grabados.', 'Hombre', 'Masculino', 219.00, 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600&auto=format&fit=crop&q=80', TRUE),
(9, 'FLD-SAT-09', 'Falda plisada de satén', 'Falda de largo midi con acabado satinado brillante y cintura elasticada cómoda. Movimiento fluido.', 'Mujer', 'Femenino', 139.00, 'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?w=600&auto=format&fit=crop&q=80', FALSE),
(10, 'ZAP-CUER-10', 'Zapatillas urbanas de cuero', 'Calzado urbano unisex en cuero vacuno blanco con suela de caucho vulcanizado cosida. Plantilla acolchada viscoelástica.', 'Calzado', 'Unisex', 289.00, 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600&auto=format&fit=crop&q=80', TRUE)
ON CONFLICT (id) DO NOTHING;

-- 4. VARIANTES DE PRODUCTO (Color, Talla, Código SKU Variante)
INSERT INTO cat_variantes (id, prenda_id, sku_variante, color, codigo_hex_color, talla, precio_adicional) VALUES
-- Blazer de lino Alma (id 1)
(1, 1, 'BLZ-LINO-01-MAR-S', 'Marfil', '#f5f5dc', 'S', 0.00),
(2, 1, 'BLZ-LINO-01-MAR-M', 'Marfil', '#f5f5dc', 'M', 0.00),
(3, 1, 'BLZ-LINO-01-MAR-L', 'Marfil', '#f5f5dc', 'L', 0.00),
(4, 1, 'BLZ-LINO-01-NEG-M', 'Negro', '#1a1a1a', 'M', 0.00),
-- Top de punto Olivia (id 2)
(5, 2, 'TOP-PNT-02-TER-S', 'Terracota', '#c85a32', 'S', 0.00),
(6, 2, 'TOP-PNT-02-TER-M', 'Terracota', '#c85a32', 'M', 0.00),
(7, 2, 'TOP-PNT-02-BLA-S', 'Blanco', '#ffffff', 'S', 0.00),
-- Pantalón sastre Milano (id 3)
(8, 3, 'PNT-SST-03-BEI-S', 'Beige', '#d2b48c', 'S', 0.00),
(9, 3, 'PNT-SST-03-BEI-M', 'Beige', '#d2b48c', 'M', 0.00),
(10, 3, 'PNT-SST-03-NEG-M', 'Negro', '#1a1a1a', 'M', 0.00),
-- Vestido midi floreado (id 4)
(11, 4, 'VES-MIDI-04-FLO-S', 'Floral Azul', '#4169e1', 'S', 0.00),
(12, 4, 'VES-MIDI-04-FLO-M', 'Floral Azul', '#4169e1', 'M', 0.00),
-- Camisa Oxford Clásica (id 5)
(13, 5, 'CAM-OXF-05-CEL-M', 'Celeste', '#87ceeb', 'M', 0.00),
(14, 5, 'CAM-OXF-05-CEL-L', 'Celeste', '#87ceeb', 'L', 0.00),
(15, 5, 'CAM-OXF-05-BLA-M', 'Blanco', '#ffffff', 'M', 0.00),
-- Polo de algodón Pima (id 6)
(16, 6, 'POL-PIMA-06-NEG-M', 'Negro', '#1a1a1a', 'M', 0.00),
(17, 6, 'POL-PIMA-06-BLA-M', 'Blanco', '#ffffff', 'M', 0.00),
(18, 6, 'POL-PIMA-06-BLA-L', 'Blanco', '#ffffff', 'L', 0.00),
-- Cardigan de punto (id 7)
(19, 7, 'CRD-PNT-07-CRE-M', 'Crema', '#fffdd0', 'M', 0.00),
-- Casaca de denim (id 8)
(20, 8, 'CSK-DNM-08-AZU-M', 'Azul Denim', '#2e4482', 'M', 0.00),
(21, 8, 'CSK-DNM-08-AZU-L', 'Azul Denim', '#2e4482', 'L', 0.00),
-- Falda plisada (id 9)
(22, 9, 'FLD-SAT-09-VER-S', 'Verde Oliva', '#556b2f', 'S', 0.00),
-- Zapatillas de cuero (id 10)
(23, 10, 'ZAP-CUER-10-BLA-39', 'Blanco Puro', '#ffffff', '39', 0.00),
(24, 10, 'ZAP-CUER-10-BLA-41', 'Blanco Puro', '#ffffff', '41', 0.00)
ON CONFLICT (id) DO NOTHING;

-- 5. STOCK LOCAL POR SUCURSAL (Clave compuesta variante_id + sucursal_id)
-- Sede 1: Miraflores, Sede 2: Surco, Sede 3: San Miguel, Sede 4: Plaza Norte
INSERT INTO inv_stock_local (variante_id, sucursal_id, cantidad_disponible, stock_minimo) VALUES
-- Blazer en las 4 sedes
(1, 1, 8, 2), (1, 2, 4, 2), (1, 3, 5, 2), (1, 4, 3, 2),
(2, 1, 12, 3), (2, 2, 7, 2), (2, 3, 6, 2), (2, 4, 0, 2),
(3, 1, 6, 2), (3, 2, 3, 1), (3, 3, 4, 1), (3, 4, 5, 2),
(4, 1, 10, 2), (4, 2, 8, 2), (4, 3, 2, 1), (4, 4, 6, 2),
-- Top Olivia
(5, 1, 15, 3), (5, 2, 10, 2), (5, 3, 8, 2), (5, 4, 9, 2),
(6, 1, 14, 3), (6, 2, 9, 2), (6, 3, 11, 2), (6, 4, 8, 2),
(7, 1, 8, 2), (7, 2, 5, 2), (7, 3, 4, 1), (7, 4, 6, 2),
-- Pantalón Milano
(8, 1, 7, 2), (8, 2, 4, 1), (8, 3, 5, 2), (8, 4, 3, 1),
(9, 1, 9, 2), (9, 2, 6, 2), (9, 3, 8, 2), (9, 4, 5, 2),
(10, 1, 11, 2), (10, 2, 7, 2), (10, 3, 6, 2), (10, 4, 8, 2),
-- Otros artículos
(11, 1, 5, 2), (11, 2, 4, 1), (11, 3, 3, 1), (11, 4, 2, 1),
(12, 1, 8, 2), (12, 2, 5, 2), (12, 3, 4, 1), (12, 4, 6, 2),
(13, 1, 14, 3), (13, 2, 10, 2), (13, 3, 9, 2), (13, 4, 12, 2),
(14, 1, 10, 2), (14, 2, 8, 2), (14, 3, 7, 2), (14, 4, 5, 2),
(15, 1, 12, 2), (15, 2, 9, 2), (15, 3, 8, 2), (15, 4, 11, 2),
(16, 1, 20, 5), (16, 2, 15, 4), (16, 3, 18, 4), (16, 4, 22, 5),
(17, 1, 25, 5), (17, 2, 18, 4), (17, 3, 20, 4), (17, 4, 24, 5),
(18, 1, 16, 4), (18, 2, 12, 3), (18, 3, 14, 3), (18, 4, 15, 3),
(19, 1, 7, 2), (19, 2, 5, 1), (19, 3, 4, 1), (19, 4, 3, 1),
(20, 1, 6, 2), (20, 2, 4, 1), (20, 3, 5, 2), (20, 4, 2, 1),
(21, 1, 8, 2), (21, 2, 6, 2), (21, 3, 4, 1), (21, 4, 5, 1),
(22, 1, 9, 2), (22, 2, 5, 1), (22, 3, 6, 2), (22, 4, 4, 1),
(23, 1, 5, 1), (23, 2, 4, 1), (23, 3, 3, 1), (23, 4, 4, 1),
(24, 1, 6, 2), (24, 2, 5, 1), (24, 3, 4, 1), (24, 4, 3, 1)
ON CONFLICT (variante_id, sucursal_id) DO UPDATE SET cantidad_disponible = EXCLUDED.cantidad_disponible;

-- 6. RESERVAS CLICK & COLLECT DE EJEMPLO (Coincidentes con las capturas del informe UTP)
INSERT INTO trx_reservas (
    id, codigo_reserva, cliente_id, cliente_nombre, cliente_apellidos,
    cliente_correo, cliente_dni, cliente_telefono, sucursal_recojo_id,
    metodo_entrega, metodo_pago, estado_reserva, subtotal, descuento, costo_envio, total,
    codigo_qr, notas_entrega, fecha_reserva
) VALUES
(1, 'LP-0248', 4, 'Lucía', 'Fernández Ruiz', 'lucia.fernandez@gmail.com', '72819201', '987112233', 1,
 'Click & Collect', 'Online', 'Pendiente de empaque', 438.00, 0.00, 0.00, 438.00,
 'QR-LP-0248-MIRAFLORES', 'Recogerá en horario de tarde', CURRENT_TIMESTAMP - INTERVAL '2 hours'),

(2, 'LP-0247', 5, 'Carlos', 'Mendoza Alba', 'carlos.mendoza@gmail.com', '73829104', '944332211', 1,
 'Click & Collect', 'Online', 'Pendiente de empaque', 129.00, 0.00, 0.00, 129.00,
 'QR-LP-0247-MIRAFLORES', 'Favor empacar para regalo', CURRENT_TIMESTAMP - INTERVAL '3 hours'),

(3, 'LP-0246', 4, 'Valentina', 'Torres Lima', 'valentina.torres@gmail.com', '74561230', '955443322', 1,
 'Click & Collect', 'Online', 'Listo para recojo', 159.00, 0.00, 0.00, 159.00,
 'QR-LP-0246-MIRAFLORES', 'Confirmado aviso por WhatsApp', CURRENT_TIMESTAMP - INTERVAL '5 hours'),

(4, 'LP-0245', NULL, 'Diego', 'Ramírez Castro', 'diego.ramirez@hotmail.com', '70918273', '981992288', 1,
 'Click & Collect', 'Online', 'Pendiente de empaque', 79.00, 0.00, 0.00, 79.00,
 'QR-LP-0245-MIRAFLORES', '', CURRENT_TIMESTAMP - INTERVAL '6 hours'),

(5, 'LP-0244', NULL, 'Camila', 'Rojas Bellido', 'camila.rojas@outlook.com', '76543219', '977665544', 1,
 'Click & Collect', 'Online', 'Listo para recojo', 169.00, 0.00, 0.00, 169.00,
 'QR-LP-0244-MIRAFLORES', 'Cliente avisó que vendrá a las 6pm', CURRENT_TIMESTAMP - INTERVAL '7 hours'),

(6, 'LP-0243', NULL, 'Andrés', 'Silva Prado', 'andres.silva@yahoo.com', '71239847', '966554433', 1,
 'Click & Collect', 'Online', 'Pendiente de empaque', 219.00, 0.00, 0.00, 219.00,
 'QR-LP-0243-MIRAFLORES', '', CURRENT_TIMESTAMP - INTERVAL '8 hours'),

(7, 'LP-0242', NULL, 'Sofía', 'Herrera Montes', 'sofia.herrera@gmail.com', '75618290', '933221100', 1,
 'Click & Collect', 'Online', 'Listo para recojo', 218.00, 0.00, 0.00, 218.00,
 'QR-LP-0242-MIRAFLORES', '', CURRENT_TIMESTAMP - INTERVAL '9 hours'),

(8, 'LP-0241', NULL, 'Mariela', 'Cesti Vargas', 'mariela.cesti@gmail.com', '74321980', '922110099', 1,
 'Click & Collect', 'Online', 'Pendiente de empaque', 149.00, 0.00, 0.00, 149.00,
 'QR-LP-0241-MIRAFLORES', '', CURRENT_TIMESTAMP - INTERVAL '10 hours'),

(9, 'LP-0239', 4, 'Valentina', 'Rojas', 'valentina.rojas@gmail.com', '74561230', '955443322', 1,
 'Click & Collect', 'Online', 'Entregado', 368.00, 0.00, 0.00, 368.00,
 'QR-LP-0239-MIRAFLORES', 'Entregado con DNI verificado', CURRENT_TIMESTAMP - INTERVAL '1 day')
ON CONFLICT (id) DO NOTHING;

-- 7. DETALLES DE LAS RESERVAS
INSERT INTO trx_detalle_reserva (reserva_id, variante_id, cantidad, precio_unitario, subtotal) VALUES
-- Pedido LP-0248 (Blazer + Pantalón sastre)
(1, 2, 1, 249.00, 249.00),
(1, 9, 1, 189.00, 189.00),
-- Pedido LP-0247 (Camisa Oxford)
(2, 13, 1, 129.00, 129.00),
-- Pedido LP-0246 (Vestido midi)
(3, 12, 1, 159.00, 159.00),
-- Pedido LP-0245 (Polo de algodón)
(4, 16, 1, 79.00, 79.00),
-- Pedido LP-0244 (Cardigan)
(5, 19, 1, 169.00, 169.00),
-- Pedido LP-0243 (Casaca Denim)
(6, 20, 1, 219.00, 219.00),
-- Pedido LP-0242 (Falda + Polo)
(7, 22, 1, 139.00, 139.00),
(7, 17, 1, 79.00, 79.00),
-- Pedido LP-0241 (Chompa)
(8, 1, 1, 149.00, 149.00),
-- Pedido LP-0239 (Blazer de lino + Top de punto Olivia = S/ 368.00 idéntico al mockup del informe)
(9, 2, 1, 249.00, 249.00),
(9, 6, 1, 119.00, 119.00);

-- Reiniciar secuencias para futuros INSERTs automáticos
SELECT setval('sys_usuarios_id_seq', (SELECT MAX(id) FROM sys_usuarios));
SELECT setval('cfg_sucursales_id_seq', (SELECT MAX(id) FROM cfg_sucursales));
SELECT setval('cat_prendas_id_seq', (SELECT MAX(id) FROM cat_prendas));
SELECT setval('cat_variantes_id_seq', (SELECT MAX(id) FROM cat_variantes));
SELECT setval('trx_reservas_id_seq', (SELECT MAX(id) FROM trx_reservas));
SELECT setval('trx_detalle_reserva_id_seq', (SELECT MAX(id) FROM trx_detalle_reserva));
