import mongoose from 'mongoose';
import logger from './logger.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Get the directory name
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from the correct path
dotenv.config({ path: path.join(__dirname, '../../.env') });

// Log to see if env vars are loaded
console.log('Current directory:', process.cwd());
console.log('MONGODB_URI from env:', process.env.MONGODB_URI);

const connectDB = async () => {
  try {
    // Get MongoDB URI from environment
    const uri = process.env.MONGODB_URI;
    
    // Log for debugging
    logger.info('Attempting to connect to MongoDB', { 
      uri: uri ? 'URI is defined' : 'URI is undefined',
      cwd: process.cwd(),
      nodeEnv: process.env.NODE_ENV
    });
    
    if (!uri) {
      throw new Error('MONGODB_URI is not defined in environment variables. Please check your .env file.');
    }

    const options = {
      autoIndex: process.env.NODE_ENV !== 'production',
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    };

    // Only add auth if credentials are provided
    if (process.env.MONGODB_USER && process.env.MONGODB_PASSWORD) {
      options.user = process.env.MONGODB_USER;
      options.pass = process.env.MONGODB_PASSWORD;
    }

    logger.info('Connecting to MongoDB...', { uri: uri.replace(/:[^:]*@/, ':***@') }); // Hide password in logs
    const conn = await mongoose.connect(uri, options);

    logger.info(`MongoDB Connected: ${conn.connection.host}`);
    
    mongoose.connection.on('error', (error) => {
      logger.error('MongoDB connection error:', error);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });

    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      logger.info('MongoDB connection closed through app termination');
      process.exit(0);
    });

  } catch (error) {
    logger.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

export default connectDB;