import { jest } from '@jest/globals';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.test' });

// Increase timeout
jest.setTimeout(30000);

// Mock MongoDB
beforeAll(async () => {
  const url = process.env.MONGODB_URI || 'mongodb://localhost:27017/notification-service-test';
  await mongoose.connect(url);
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany();
  }
});