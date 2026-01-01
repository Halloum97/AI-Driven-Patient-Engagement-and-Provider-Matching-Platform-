/**
 * Database Module - Main Export
 * Central point for all database operations
 */

export { dbConfig, validateDatabaseConfig, getConfigSummary, isDevelopment, isProduction } from './config.js';
export { initializePool, getPool, query, transaction, closePool, getPoolStats } from './pool.js';

/**
 * Usage Examples:
 * 
 * // Initialize pool on app startup
 * import { initializePool } from './db/index.js';
 * await initializePool();
 * 
 * // Execute simple queries
 * import { query } from './db/index.js';
 * const result = await query('SELECT * FROM providers WHERE accepting_new_clients = $1', [true]);
 * 
 * // Execute transactions
 * import { transaction } from './db/index.js';
 * const result = await transaction(async (client) => {
 *     await client.query('UPDATE appointment_slots SET is_booked = $1 WHERE slot_id = $2', [true, slotId]);
 *     await client.query('INSERT INTO bookings (booking_id, slot_id, provider_id) VALUES ($1, $2, $3)', [bookingId, slotId, providerId]);
 *     return { success: true };
 * });
 */
