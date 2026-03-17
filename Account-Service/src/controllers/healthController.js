import { readFile } from 'fs/promises';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const getServiceVersion = async () => {
  try {
    const packagePath = join(__dirname, '../../package.json');
    const packageJson = await readFile(packagePath, 'utf8');
    return JSON.parse(packageJson).version;
  } catch {
    return 'unknown';
  }
};

export const healthCheck = async (req, res) => {
  const version = await getServiceVersion();
  
  res.status(200).json({
    status: 'ok',
    service: process.env.SERVICE_NAME || 'account-service',
    version,
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
};

export const readinessCheck = async (req, res) => {
  // Check database connection
  try {
    await db.query('SELECT 1');
    res.status(200).json({ status: 'ready' });
  } catch (error) {
    res.status(503).json({ status: 'not ready', reason: 'database connection failed' });
  }
};

export const livenessCheck = (req, res) => {
  res.status(200).json({ status: 'alive' });
};