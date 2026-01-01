/**
 * Database Connection Pool
 * Manages PostgreSQL connections using pg package
 * 
 * NOTE: This module requires 'pg' package to be installed
 * Run: npm install pg
 */

import pg from 'pg';
import { dbConfig, validateDatabaseConfig, getConfigSummary } from './config.js';

const { Pool } = pg;

let pool = null;

/**
 * Initialize database connection pool
 * @returns {Promise<Pool>} PostgreSQL connection pool
 */
export async function initializePool() {
    if (pool) {
        console.log('[DB] Connection pool already initialized');
        return pool;
    }
    
    try {
        // Validate configuration before attempting connection
        validateDatabaseConfig();
        
        // Create connection pool
        pool = new Pool({
            connectionString: dbConfig.connectionString,
            ...dbConfig.pool,
            ssl: dbConfig.ssl,
        });
        
        // Handle pool errors
        pool.on('error', (err) => {
            console.error('[DB] Unexpected pool error:', err);
        });
        
        // Test the connection
        const client = await pool.connect();
        const result = await client.query('SELECT NOW() as current_time, version() as pg_version');
        client.release();
        
        const config = getConfigSummary();
        console.log('[DB] Connection pool initialized successfully');
        console.log('[DB] Connected to:', `${config.host}:${config.port}/${config.database}`);
        console.log('[DB] Pool size:', `${config.poolMin}-${config.poolMax} connections`);
        console.log('[DB] PostgreSQL version:', result.rows[0].pg_version.split(' ')[0] + ' ' + result.rows[0].pg_version.split(' ')[1]);
        
        return pool;
    } catch (error) {
        console.error('[DB] Failed to initialize connection pool:', error.message);
        throw error;
    }
}

/**
 * Get the connection pool instance
 * @returns {Pool|null} PostgreSQL connection pool or null if not initialized
 */
export function getPool() {
    if (!pool) {
        throw new Error('Database pool not initialized. Call initializePool() first.');
    }
    return pool;
}

/**
 * Execute a query with automatic connection handling
 * @param {string} text - SQL query text
 * @param {Array} params - Query parameters
 * @returns {Promise<Object>} Query result
 */
export async function query(text, params) {
    const client = await pool.connect();
    try {
        const result = await client.query(text, params);
        return result;
    } catch (error) {
        console.error('[DB] Query error:', error.message);
        throw error;
    } finally {
        client.release();
    }
}

/**
 * Execute a transaction with automatic rollback on error
 * @param {Function} callback - Async function that receives a client
 * @returns {Promise<any>} Result from the callback
 */
export async function transaction(callback) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await callback(client);
        await client.query('COMMIT');
        return result;
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('[DB] Transaction error:', error.message);
        throw error;
    } finally {
        client.release();
    }
}

/**
 * Close the connection pool gracefully
 * @returns {Promise<void>}
 */
export async function closePool() {
    if (pool) {
        console.log('[DB] Closing connection pool...');
        await pool.end();
        pool = null;
        console.log('[DB] Connection pool closed');
    }
}

/**
 * Get pool statistics
 * @returns {Object} Pool statistics
 */
export function getPoolStats() {
    if (!pool) {
        return { initialized: false };
    }
    
    return {
        initialized: true,
        totalCount: pool.totalCount,
        idleCount: pool.idleCount,
        waitingCount: pool.waitingCount,
    };
}

// Graceful shutdown handlers
process.on('SIGINT', async () => {
    await closePool();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    await closePool();
    process.exit(0);
});
