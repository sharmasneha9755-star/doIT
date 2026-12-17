import './env.js';
import mysql from 'mysql2/promise';

/**
 * MySQL connection pool configured from environment variables.
 */
export const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'doit_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: ['DATE'],
});

/**
 * Verifies database connectivity by acquiring and releasing a pooled connection.
 * @returns {Promise<boolean>}
 */
export async function testConnection() {
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.ping();
    return true;
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

export default pool;
