#!/usr/bin/env node
/**
 * Minimal migration runner: executes every *.sql file in /migrations
 * in alphabetical order against the configured MySQL database.
 * Safe to re-run because every migration uses CREATE TABLE IF NOT EXISTS.
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function main() {
  const dir = path.join(__dirname, '..', 'migrations');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.sql')).sort();

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'atlas_whatsup',
    multipleStatements: true
  });

  for (const file of files) {
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    process.stdout.write(`Running ${file}... `);
    await conn.query(sql);
    console.log('ok');
  }

  await conn.end();
  console.log('All migrations applied.');
}

main().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
