import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Try multiple possible locations for .env file
const possiblePaths = [
  path.resolve(__dirname, '../../.env'), // project root (when running from src)
  path.resolve(process.cwd(), '.env'),   // current working directory
  path.resolve(__dirname, '../.env'),     // parent of src
];

let envPath = null;
for (const testPath of possiblePaths) {
  if (fs.existsSync(testPath)) {
    envPath = testPath;
    break;
  }
}

if (!envPath) {
  console.error('❌ Could not find .env file in any of these locations:');
  possiblePaths.forEach(p => console.error(`   - ${p}`));
  console.error('\nPlease create a .env file in your project root directory.');
  process.exit(1);
}

console.log(`📁 Loading .env from: ${envPath}`);
const result = dotenv.config({ path: envPath });

if (result.error) {
  console.error('❌ Error loading .env file:', result.error.message);
  process.exit(1);
}

const requiredEnvVars = [
  'NODE_ENV',
  'PORT',
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
  'TRANSACTION_SERVICE_URL',
  'JWT_SECRET',
  'CRON_SECRET'
];

// Optional env vars with defaults
const optionalEnvVars = {
  DB_POOL_MIN: '2',
  DB_POOL_MAX: '10',
  TRANSACTION_SERVICE_TIMEOUT: '5000',
  LOG_LEVEL: 'info'
};

// Check required environment variables
const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar]);

if (missingEnvVars.length > 0) {
  console.error('❌ Missing required environment variables:');
  missingEnvVars.forEach(envVar => console.error(`   - ${envVar}`));
  console.error('\nPlease check your .env file at:', envPath);
  console.error('See .env.example for reference.\n');
  
  // Print current values for debugging
  console.log('Current environment values:');
  requiredEnvVars.forEach(envVar => {
    if (process.env[envVar]) {
      console.log(`   ✅ ${envVar} is set`);
    } else {
      console.log(`   ❌ ${envVar} is NOT set`);
    }
  });
  
  process.exit(1);
}

// Validate PORT is a number
const port = parseInt(process.env.PORT, 10);
if (isNaN(port) || port <= 0 || port > 65535) {
  console.error('❌ PORT must be a valid number between 1 and 65535');
  process.exit(1);
}

// Validate DB_PORT is a number
const dbPort = parseInt(process.env.DB_PORT, 10);
if (isNaN(dbPort) || dbPort <= 0 || dbPort > 65535) {
  console.error('❌ DB_PORT must be a valid number between 1 and 65535');
  process.exit(1);
}

// Validate pool settings
const poolMin = parseInt(process.env.DB_POOL_MIN || optionalEnvVars.DB_POOL_MIN, 10);
const poolMax = parseInt(process.env.DB_POOL_MAX || optionalEnvVars.DB_POOL_MAX, 10);

if (isNaN(poolMin) || poolMin < 0) {
  console.error('❌ DB_POOL_MIN must be a valid number >= 0');
  process.exit(1);
}

if (isNaN(poolMax) || poolMax < poolMin) {
  console.error('❌ DB_POOL_MAX must be a valid number >= DB_POOL_MIN');
  process.exit(1);
}

// Validate transaction service timeout
const transactionTimeout = parseInt(process.env.TRANSACTION_SERVICE_TIMEOUT || optionalEnvVars.TRANSACTION_SERVICE_TIMEOUT, 10);
if (isNaN(transactionTimeout) || transactionTimeout < 1000) {
  console.error('❌ TRANSACTION_SERVICE_TIMEOUT must be a valid number >= 1000');
  process.exit(1);
}

// Validate NODE_ENV
const validNodeEnvs = ['development', 'test', 'production', 'staging'];
if (!validNodeEnvs.includes(process.env.NODE_ENV)) {
  console.error(`❌ NODE_ENV must be one of: ${validNodeEnvs.join(', ')}`);
  process.exit(1);
}

export const env = {
  nodeEnv: process.env.NODE_ENV,
  isDevelopment: process.env.NODE_ENV === 'development',
  isTest: process.env.NODE_ENV === 'test',
  isProduction: process.env.NODE_ENV === 'production',
  isStaging: process.env.NODE_ENV === 'staging',
  
  port,
  
  db: {
    host: process.env.DB_HOST,
    port: dbPort,
    name: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    poolMin,
    poolMax,
    connectionString: `postgresql://${process.env.DB_USER}:${process.env.DB_PASSWORD}@${process.env.DB_HOST}:${dbPort}/${process.env.DB_NAME}`,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  },
  
  transactionService: {
    url: process.env.TRANSACTION_SERVICE_URL,
    timeout: transactionTimeout,
  },
  
  jwtSecret: process.env.JWT_SECRET,
  cronSecret: process.env.CRON_SECRET,
  
  serviceName: 'loan-service',
  logLevel: process.env.LOG_LEVEL || optionalEnvVars.LOG_LEVEL,
  
  envFilePath: envPath
};

// Log successful configuration (only in development)
if (env.isDevelopment) {
  console.log('\n✅ Environment variables loaded successfully');
  console.log(`   📁 From: ${env.envFilePath}`);
  console.log(`   🌍 Environment: ${env.nodeEnv}`);
  console.log(`   🚀 Service: ${env.serviceName} on port ${env.port}`);
  console.log(`   🗄️  Database: ${env.db.host}:${env.db.port}/${env.db.name}`);
  console.log(`   📊 Pool: min=${env.db.poolMin}, max=${env.db.poolMax}`);
  console.log(`   📝 Log Level: ${env.logLevel}\n`);
}