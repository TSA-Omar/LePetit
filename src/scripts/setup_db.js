const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function setup() {
    console.log('--- Configuración Automática de PostgreSQL para LePetit ---');
    const password = process.env.PG_PASSWORD || '123456';
    const user = process.env.PG_USER || 'postgres';
    const host = process.env.PG_HOST || 'localhost';
    const port = parseInt(process.env.PG_PORT || '5432', 10);
    const dbName = process.env.PG_DATABASE || 'lepetit_db';

    // 1. Conectar a postgres default para asegurar que lepetit_db existe
    const adminClient = new Client({ host, port, user, password, database: 'postgres' });
    try {
        await adminClient.connect();
        const checkDb = await adminClient.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
        if (checkDb.rows.length === 0) {
            console.log(`[PostgreSQL] Creando base de datos "${dbName}"...`);
            await adminClient.query(`CREATE DATABASE "${dbName}"`);
            console.log(`[PostgreSQL] Base de datos "${dbName}" creada con éxito.`);
        } else {
            console.log(`[PostgreSQL] Base de datos "${dbName}" ya existe.`);
        }
        await adminClient.end();
    } catch (e) {
        console.error('[PostgreSQL Error al verificar BD]:', e.message);
        if (adminClient) await adminClient.end();
    }

    // 2. Conectar a lepetit_db y ejecutar schema.sql y seed.sql
    const appClient = new Client({ host, port, user, password, database: dbName });
    try {
        await appClient.connect();
        console.log(`[PostgreSQL] Conectado a "${dbName}".`);

        console.log('[PostgreSQL] Ejecutando schema.sql...');
        const schemaSql = fs.readFileSync(path.join(__dirname, '../../database/schema.sql'), 'utf-8');
        await appClient.query(schemaSql);
        console.log('[PostgreSQL] Esquema creado / verificado.');

        console.log('[PostgreSQL] Ejecutando seed.sql...');
        const seedSql = fs.readFileSync(path.join(__dirname, '../../database/seed.sql'), 'utf-8');
        await appClient.query(seedSql);
        console.log('[PostgreSQL] Datos iniciales (Seed) cargados exitosamente.');

        // Verificar conteo de tablas
        const rSucs = await appClient.query('SELECT count(*) FROM cfg_sucursales');
        const rPrendas = await appClient.query('SELECT count(*) FROM cat_prendas');
        const rReservas = await appClient.query('SELECT count(*) FROM trx_reservas');
        console.log(`[PostgreSQL Resumen]: ${rSucs.rows[0].count} sucursales, ${rPrendas.rows[0].count} prendas, ${rReservas.rows[0].count} reservas.`);

        await appClient.end();
        console.log('--- Configuración de Base de Datos Completada al 100% ---');
    } catch (e) {
        console.error('[PostgreSQL Error al ejecutar scripts]:', e.message);
        if (appClient) await appClient.end();
    }
}

if (require.main === module) {
    setup();
}

module.exports = setup;
