import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '.env') });

// Create a test token
const token = jwt.sign(
  { 
    sub: 'user-123',           // Subject (user ID)
    name: 'Test User',          // User name
    email: 'test@example.com',  // User email
    role: 'user',               // User role
    iat: Math.floor(Date.now() / 1000) // Issued at
  },
  process.env.JWT_SECRET || 'dev-secret-key-123',
  { expiresIn: '24h' } // Token expires in 24 hours
);

console.log('\n=== JWT Token Generated ===\n');
console.log('Token:', token);
console.log('\n=== Use this in your requests ===\n');
console.log('Authorization: Bearer', token);
console.log('\n=== Decoded Token ===\n');
console.log(jwt.decode(token));