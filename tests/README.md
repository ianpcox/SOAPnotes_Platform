# Test Suite Structure

## Directory Structure

```
tests/
├── unit/                    # Unit tests (70% of tests)
│   ├── services/
│   │   ├── soap-note-service.test.ts
│   │   ├── access-control-service.test.ts
│   │   ├── data-filter-service.test.ts
│   │   └── task-service.test.ts
│   ├── repositories/
│   ├── validators/
│   │   └── soap-note-validator.test.ts
│   ├── utils/
│   └── models/
├── integration/            # Integration tests (25% of tests)
│   ├── api/
│   │   └── soap-notes-api.test.ts
│   ├── database/
│   ├── auth/
│   └── notifications/
├── e2e/                    # End-to-end tests (5% of tests)
│   ├── flows/
│   │   ├── provider-creates-note.spec.ts
│   │   └── advisor-views-note.spec.ts
│   └── security/
├── fixtures/               # Test data and factories
│   ├── factories/
│   │   ├── soap-note-factory.ts
│   │   └── user-factory.ts
│   └── seeders/
│       └── database-seeder.ts
└── config/                 # Test configuration
    └── jest-setup.ts
```

## Running Tests

### Unit Tests
```bash
npm run test:unit
```

### Integration Tests
```bash
npm run test:integration
```

### E2E Tests
```bash
npm run test:e2e
```

### All Tests
```bash
npm test
```

### With Coverage
```bash
npm run test:coverage
```

### Watch Mode
```bash
npm run test:watch
```

## Test Coverage Requirements

- **Overall Coverage:** 80%+
- **Critical Components:** 90%+ (Access Control, Data Filtering)
- **Services:** 85%+
- **Repositories:** 85%+
- **Validators:** 95%+

## Test Data

Test data is managed through factories and seeders. Always clean up test data after tests complete.

### Using Factories

```typescript
import { SoapNoteFactory } from '../fixtures/factories/soap-note-factory';

const note = SoapNoteFactory.createMinimal();
const noteWithMedication = SoapNoteFactory.createWithMedication();
const noteWithTask = SoapNoteFactory.createWithTask();
```

### Using Seeders

```typescript
import { DatabaseSeeder } from '../fixtures/seeders/database-seeder';

beforeAll(async () => {
  await DatabaseSeeder.seedUsers();
  const users = await DatabaseSeeder.getTestUsers();
});
```

## CI/CD

Tests run automatically on:
- Every commit (unit tests)
- Pull requests (unit + integration)
- Pre-merge (full suite)
- Pre-release (full suite + extended tests)

## Test Execution Order

1. **Unit Tests** - Fast, isolated, no external dependencies
2. **Integration Tests** - Require database, test API endpoints
3. **E2E Tests** - Full browser automation, test complete flows

## Writing New Tests

### Unit Test Template
```typescript
import { describe, it, expect, beforeEach, jest } from '@jest/globals';

describe('Service Name', () => {
  let service: Service;
  let mockDependency: jest.Mocked<Dependency>;

  beforeEach(() => {
    mockDependency = {
      method: jest.fn()
    } as any;
    service = new Service(mockDependency);
  });

  describe('methodName', () => {
    it('should do something', async () => {
      // Arrange
      mockDependency.method.mockResolvedValue('value');

      // Act
      const result = await service.methodName();

      // Assert
      expect(result).toBe('expected');
      expect(mockDependency.method).toHaveBeenCalled();
    });
  });
});
```

### Integration Test Template
```typescript
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import { app } from '../../../src/app';

describe('API Endpoint', () => {
  beforeAll(async () => {
    // Setup test data
  });

  afterAll(async () => {
    // Cleanup
  });

  it('should handle request', async () => {
    const response = await request(app)
      .get('/api/endpoint')
      .set('Authorization', 'Bearer token');

    expect(response.status).toBe(200);
  });
});
```

## Best Practices

1. **Isolation** - Each test should be independent
2. **Cleanup** - Always clean up test data
3. **Naming** - Use descriptive test names
4. **Arrange-Act-Assert** - Follow AAA pattern
5. **Mock External Dependencies** - Don't call real APIs or databases in unit tests
6. **Test Edge Cases** - Include boundary conditions
7. **Test Error Cases** - Verify error handling
8. **Keep Tests Fast** - Unit tests should run in milliseconds

## Debugging Tests

### Run Single Test File
```bash
npm test -- soap-note-service.test.ts
```

### Run Tests Matching Pattern
```bash
npm test -- --testNamePattern="should create"
```

### Debug Mode
```bash
node --inspect-brk node_modules/.bin/jest --runInBand
```

## Coverage Reports

Coverage reports are generated in the `coverage/` directory:
- `coverage/lcov-report/index.html` - HTML report
- `coverage/lcov.info` - LCOV format for CI/CD

View HTML report:
```bash
open coverage/lcov-report/index.html
```
