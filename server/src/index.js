import app from './app.js';
import { testConnection } from './config/db.js';

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await testConnection();
    console.log('MySQL connection verified');
  } catch (err) {
    console.warn('Warning: MySQL connection check failed on startup:', err.message);
  }

  app.listen(PORT, () => {
    console.log(`doIT server listening on port ${PORT}`);
  });
}

startServer();
