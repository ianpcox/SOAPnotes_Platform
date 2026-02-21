import { jest } from '@jest/globals';

// Set test timeout
jest.setTimeout(30000);

// Mock environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgresql://test:test@localhost:5432/lifepact_test';

// Global test setup
beforeAll(async () => {
  // Setup test database connection
  // Initialize test data if needed
});

afterAll(async () => {
  // Cleanup test database
  // Close connections
});

// Global mocks
global.console = {
  ...console,
  // Suppress console logs in tests unless needed
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
};
