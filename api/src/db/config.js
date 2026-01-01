/**
 * Database Configuration
 * Handles PostgreSQL connection settings and pool configuration
 */

import 'dotenv/config';

/**
 * Database connection configuration
 * Supports both connection string (DATABASE_URL) and individual parameters
 */
export const dbConfig = {
    // Use DATABASE_URL if provided, otherwise construct from individual params
    connectionString: process.env.DATABASE_URL || 
        `postgresql://${process.env.DB_USER}:${process.env.DB_PASSWORD}@${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`,
    
    // Connection pool settings for optimal performance
    pool: {
        min: parseInt(process.env.DB_POOL_MIN || '2', 10),
        max: parseInt(process.env.DB_POOL_MAX || '10', 10),
        idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT_MS || '30000', 10),
        connectionTimeoutMillis: parseInt(process.env.DB_CONNECTION_TIMEOUT_MS || '2000', 10),
    },
    
    // SSL configuration (required for production databases)
    ssl: process.env.DB_SSL === 'true' ? {
        rejectUnauthorized: false, // Set to true in production with valid certificates
    } : false,
};

/**
 * Environment-specific settings
 */
export const isDevelopment = process.env.NODE_ENV !== 'production';
export const isProduction = process.env.NODE_ENV === 'production';

/**
 * Validate required environment variables
 */
export function validateDatabaseConfig() {
    const errors = [];
    
    // Check if either DATABASE_URL or individual params are provided
    if (!process.env.DATABASE_URL) {
        const requiredParams = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
        const missing = requiredParams.filter(param => !process.env[param]);
        
        if (missing.length > 0) {
            errors.push(`Missing required database configuration: ${missing.join(', ')}`);
            errors.push('Provide either DATABASE_URL or all individual DB_* parameters');
        }
    }
    
    // Validate pool settings
    const poolMin = parseInt(process.env.DB_POOL_MIN || '2', 10);
    const poolMax = parseInt(process.env.DB_POOL_MAX || '10', 10);
    
    if (poolMin >= poolMax) {
        errors.push(`DB_POOL_MIN (${poolMin}) must be less than DB_POOL_MAX (${poolMax})`);
    }
    
    if (poolMin < 1) {
        errors.push('DB_POOL_MIN must be at least 1');
    }
    
    if (errors.length > 0) {
        throw new Error(`Database configuration errors:\n${errors.join('\n')}`);
    }
    
    return true;
}

/**
 * Get database configuration summary (safe for logging)
 */
export function getConfigSummary() {
    const url = new URL(dbConfig.connectionString);
    return {
        host: url.hostname,
        port: url.port,
        database: url.pathname.substring(1),
        user: url.username,
        poolMin: dbConfig.pool.min,
        poolMax: dbConfig.pool.max,
        ssl: dbConfig.ssl !== false,
        environment: process.env.NODE_ENV || 'development',
    };
}
