#!/usr/bin/env node
import 'dotenv/config';
import { initializePool, query, closePool } from './src/db/index.js';

async function run() {
  console.log('[test-db] Starting DB connection test');
  try {
    await initializePool();

    // Simple read: count providers
    const countRes = await query('SELECT COUNT(*)::int as c FROM providers');
    console.log('[test-db] providers count:', countRes.rows[0].c);

    // Simple write: insert a temporary FAQ row, read it back, then delete
    const key = '_test_db_conn_key';
    const insertText = 'INSERT INTO faqs(key, question, answer, created_at, updated_at) VALUES ($1,$2,$3,now(),now())';
    await query(insertText, [key, 'DB connection test question', 'DB connection test answer']);

    const readRes = await query('SELECT answer FROM faqs WHERE key = $1', [key]);
    console.log('[test-db] seed read:', readRes.rows.length ? readRes.rows[0].answer : '<not found>');

    await query('DELETE FROM faqs WHERE key = $1', [key]);
    console.log('[test-db] cleanup done');

    console.log('[test-db] Completed successfully');
  } catch (err) {
    console.error('[test-db] Error during DB test:', err);
    process.exitCode = 2;
  } finally {
    try {
      await closePool();
    } catch (e) {
      // ignore
    }
  }
}

run();
