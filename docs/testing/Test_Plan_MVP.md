# Test Plan for MVP - SOAP Notes System

## Overview

This document outlines the comprehensive test strategy based on the Test Pyramid to achieve sufficient coverage for MVP release to User Acceptance Testing (UAT). The test pyramid emphasizes a large base of unit tests, a moderate middle layer of integration tests, and a small top layer of end-to-end tests.

---

## Test Pyramid Structure

```
                    /\
                   /  \
                  / E2E \          (10-20 tests)
                 /______\
                /        \
               /Integration\        (50-100 tests)
              /____________\
             /              \
            /   Unit Tests    \     (500-1000+ tests)
           /__________________\
```

### Test Distribution
- **Unit Tests:** 70% of total tests (~700-1000 tests)
- **Integration Tests:** 25% of total tests (~250-350 tests)
- **E2E Tests:** 5% of total tests (~50-100 tests)

---

## 1. Unit Tests (Base Layer)

> **Note:** Actual test implementations have been created. See `tests/unit/` directory for complete test files.

### 1.1 SOAP Note Service Tests

**File:** `tests/unit/services/soap-note-service.test.ts` ✅ **IMPLEMENTED**

```typescript
describe('SOAP Note Service', () => {
  describe('createSoapNote', () => {
    it('should create a new SOAP note with all required fields')
    it('should validate SOAP note structure (subjective, objective, assessment, plan)')
    it('should reject note with missing required fields')
    it('should set default status to draft')
    it('should assign version 1 to new notes')
    it('should link note to patient')
    it('should record creator information')
    it('should generate unique ID for note')
    it('should validate patient ID exists')
    it('should reject invalid patient ID')
  })

  describe('getSoapNote', () => {
    it('should retrieve note by ID')
    it('should return 404 for non-existent note')
    it('should include version information')
    it('should include sharing information')
    it('should include audit metadata')
  })

  describe('updateSoapNote', () => {
    it('should update existing note')
    it('should increment version number')
    it('should preserve previous version')
    it('should reject updates to finalized notes without permission')
    it('should validate updated data structure')
    it('should update timestamp')
  })

  describe('deleteSoapNote', () => {
    it('should soft delete note (set deleted_at)')
    it('should not hard delete note')
    it('should prevent deletion of finalized notes')
    it('should allow deletion of draft notes')
  })

  describe('shareSoapNote', () => {
    it('should share note with specified user')
    it('should set appropriate permissions')
    it('should create sharing record')
    it('should validate user exists')
    it('should prevent sharing with invalid user')
    it('should handle duplicate sharing gracefully')
  })

  describe('getPatientSoapNotes', () => {
    it('should retrieve all notes for patient')
    it('should filter by status')
    it('should paginate results')
    it('should sort by creation date')
    it('should exclude deleted notes')
  })

  describe('searchSoapNotes', () => {
    it('should search by patient name')
    it('should search by diagnosis')
    it('should search by medication name')
    it('should search by tags')
    it('should return relevance scores')
    it('should handle empty search results')
  })

  describe('getNoteHistory', () => {
    it('should return all versions of note')
    it('should order versions chronologically')
    it('should include change information')
    it('should include who made changes')
  })
})
```

**Coverage Target:** 90%+ code coverage

---

### 1.2 Access Control Service Tests

**File:** `tests/unit/services/access-control-service.test.ts` ✅ **IMPLEMENTED**

```typescript
describe('Access Control Service', () => {
  describe('checkPermission', () => {
    it('should allow medical provider to read own notes')
    it('should allow medical provider to read shared notes')
    it('should allow wellness advisor to read shared notes')
    it('should deny wellness advisor access to unshared notes')
    it('should allow patient to read own notes')
    it('should deny patient access to other patients notes')
    it('should validate JWT token')
    it('should reject expired tokens')
    it('should reject invalid tokens')
  })

  describe('filterDataByRole', () => {
    it('should return full data for medical providers')
    it('should filter sensitive data for wellness advisors')
    it('should remove exact lab values for advisors')
    it('should remove detailed diagnoses for advisors')
    it('should keep status indicators for advisors')
    it('should keep assigned tasks for advisors')
    it('should filter patient data appropriately')
  })

  describe('validateSharing', () => {
    it('should validate note is shared with user')
    it('should check sharing permissions')
    it('should validate sharing expiration')
    it('should handle revoked sharing')
  })

  describe('getUserRole', () => {
    it('should extract role from JWT token')
    it('should return correct role for provider')
    it('should return correct role for advisor')
    it('should return correct role for patient')
  })
})
```

**Coverage Target:** 95%+ code coverage (critical security component)

---

### 1.3 Data Filter Service Tests

**File:** `tests/unit/services/data-filter-service.test.ts` ✅ **IMPLEMENTED**

```typescript
describe('Data Filter Service', () => {
  describe('filterForWellnessAdvisor', () => {
    it('should remove exact lab values')
    it('should replace with status indicators')
    it('should remove detailed diagnosis codes')
    it('should keep general assessment')
    it('should keep treatment plan overview')
    it('should keep assigned tasks')
    it('should remove sensitive PHI')
    it('should preserve patient concerns')
    it('should preserve wellness advisor notes section')
  })

  describe('filterForPatient', () => {
    it('should return read-only view')
    it('should apply patient-specific restrictions')
    it('should remove provider notes if configured')
    it('should keep relevant patient information')
  })

  describe('filterLabResults', () => {
    it('should convert exact values to status')
    it('should preserve test names')
    it('should preserve dates')
    it('should calculate status correctly')
  })

  describe('filterDiagnosis', () => {
    it('should remove ICD codes')
    it('should keep general descriptions')
    it('should preserve risk factors')
  })
})
```

**Coverage Target:** 90%+ code coverage

---

### 1.4 Task Management Service Tests

**File:** `tests/unit/services/task-service.test.ts` ✅ **IMPLEMENTED**

```typescript
describe('Task Management Service', () => {
  describe('createTask', () => {
    it('should create task from SOAP note plan')
    it('should extract task from wellnessAdvisorTasks')
    it('should assign task to specified advisor')
    it('should set default status to pending')
    it('should validate assigned user is wellness advisor')
    it('should set due date')
    it('should set priority')
  })

  describe('updateTaskStatus', () => {
    it('should update task status')
    it('should validate status transitions')
    it('should prevent invalid transitions')
    it('should record completion timestamp')
    it('should allow adding completion notes')
  })

  describe('getTasksForAdvisor', () => {
    it('should return all tasks for advisor')
    it('should filter by status')
    it('should sort by due date')
    it('should identify overdue tasks')
    it('should paginate results')
  })

  describe('getTasksForNote', () => {
    it('should return all tasks for SOAP note')
    it('should include task status')
    it('should include completion information')
  })
})
```

**Coverage Target:** 85%+ code coverage

---

### 1.5 Notification Service Tests

**File:** `tests/unit/services/notification-service.test.ts`

```typescript
describe('Notification Service', () => {
  describe('sendNotification', () => {
    it('should send push notification')
    it('should send email notification')
    it('should create in-app notification')
    it('should handle notification failures gracefully')
    it('should retry failed notifications')
  })

  describe('notifyNoteShared', () => {
    it('should notify when note is shared')
    it('should include note summary')
    it('should include sharer information')
    it('should send to correct recipient')
  })

  describe('notifyTaskAssigned', () => {
    it('should notify advisor of new task')
    it('should include task details')
    it('should include due date')
    it('should include priority')
  })

  describe('notifyTaskCompleted', () => {
    it('should notify provider of task completion')
    it('should include completion notes')
    it('should include completion timestamp')
  })
})
```

**Coverage Target:** 80%+ code coverage

---

### 1.6 Repository Tests

**File:** `tests/unit/repositories/soap-note-repository.test.ts`

```typescript
describe('SOAP Note Repository', () => {
  describe('save', () => {
    it('should save note to database')
    it('should handle database errors')
    it('should validate data before saving')
    it('should encrypt sensitive fields')
  })

  describe('findById', () => {
    it('should retrieve note by ID')
    it('should return null for non-existent note')
    it('should exclude soft-deleted notes')
    it('should include related data')
  })

  describe('findByPatientId', () => {
    it('should retrieve all notes for patient')
    it('should filter by status')
    it('should paginate results')
    it('should sort correctly')
  })

  describe('update', () => {
    it('should update note in database')
    it('should preserve previous version')
    it('should handle concurrent updates')
  })
})
```

**Coverage Target:** 85%+ code coverage

---

### 1.7 Validation Tests

**File:** `tests/unit/validators/soap-note-validator.test.ts`

```typescript
describe('SOAP Note Validator', () => {
  describe('validateSoapStructure', () => {
    it('should validate all four sections present')
    it('should validate subjective section structure')
    it('should validate objective section structure')
    it('should validate assessment section structure')
    it('should validate plan section structure')
    it('should reject missing sections')
    it('should reject invalid data types')
  })

  describe('validateLabResults', () => {
    it('should validate lab result structure')
    it('should validate numeric values')
    it('should validate units')
    it('should validate reference ranges')
    it('should validate dates')
  })

  describe('validateMedications', () => {
    it('should validate medication structure')
    it('should validate dosage format')
    it('should validate frequency')
    it('should validate route')
  })

  describe('validateSharing', () => {
    it('should validate user IDs')
    it('should validate permissions array')
    it('should reject invalid permissions')
  })
})
```

**Coverage Target:** 95%+ code coverage

---

## 2. Integration Tests (Middle Layer)

### 2.1 API Endpoint Tests

**File:** `tests/integration/api/soap-notes-api.test.ts` ✅ **IMPLEMENTED**

```typescript
describe('SOAP Notes API', () => {
  describe('POST /api/v1/soap-notes', () => {
    it('should create SOAP note with valid data')
    it('should return 201 with note ID')
    it('should reject request without authentication')
    it('should reject request with invalid token')
    it('should validate request body structure')
    it('should reject missing required fields')
    it('should create sharing records when shareWith provided')
    it('should send notifications when note shared')
    it('should create tasks when assigned in plan')
  })

  describe('GET /api/v1/soap-notes/:id', () => {
    it('should return note for medical provider')
    it('should return filtered note for wellness advisor')
    it('should return 404 for non-existent note')
    it('should return 403 for unauthorized access')
    it('should include version information')
    it('should include sharing information')
    it('should log access in audit log')
  })

  describe('PUT /api/v1/soap-notes/:id', () => {
    it('should update note')
    it('should create new version')
    it('should preserve previous version')
    it('should reject update without permission')
    it('should validate updated data')
  })

  describe('POST /api/v1/soap-notes/:id/share', () => {
    it('should share note with user')
    it('should set permissions correctly')
    it('should send notification')
    it('should reject sharing with invalid user')
    it('should create audit log entry')
  })

  describe('GET /api/v1/patients/:id/soap-notes', () => {
    it('should return patient notes')
    it('should filter by status')
    it('should paginate results')
    it('should respect access controls')
    it('should return filtered view for advisors')
  })

  describe('POST /api/v1/soap-notes/:id/wellness-notes', () => {
    it('should add wellness advisor notes')
    it('should update task status')
    it('should notify provider')
    it('should reject if note not shared')
    it('should reject if no comment permission')
  })

  describe('GET /api/v1/soap-notes/search', () => {
    it('should search notes by query')
    it('should filter by patient ID')
    it('should filter by tags')
    it('should filter by date range')
    it('should return relevance scores')
    it('should respect access controls')
  })
})
```

**Coverage Target:** All API endpoints, 80%+ coverage

---

### 2.2 Database Integration Tests

**File:** `tests/integration/database/soap-notes-db.test.ts`

```typescript
describe('SOAP Notes Database Integration', () => {
  describe('Note Creation', () => {
    it('should create note with all relationships')
    it('should create sharing records')
    it('should create task records')
    it('should create audit log entries')
    it('should handle transactions correctly')
    it('should rollback on error')
  })

  describe('Note Retrieval', () => {
    it('should retrieve note with relationships')
    it('should handle soft deletes correctly')
    it('should filter by access permissions')
    it('should paginate correctly')
    it('should sort correctly')
  })

  describe('Note Updates', () => {
    it('should update note and create version')
    it('should preserve previous version')
    it('should update related records')
    it('should handle concurrent updates')
  })

  describe('Sharing Operations', () => {
    it('should create sharing record')
    it('should update viewed_at timestamp')
    it('should handle duplicate sharing')
    it('should revoke sharing correctly')
  })

  describe('Task Operations', () => {
    it('should create task from SOAP note')
    it('should update task status')
    it('should link task to note correctly')
  })

  describe('Audit Logging', () => {
    it('should log all note access')
    it('should log all note changes')
    it('should log sharing actions')
    it('should create immutable audit trail')
  })
})
```

**Coverage Target:** All database operations, 85%+ coverage

---

### 2.3 Authentication & Authorization Tests

**File:** `tests/integration/auth/access-control.test.ts`

```typescript
describe('Access Control Integration', () => {
  describe('JWT Authentication', () => {
    it('should authenticate valid token')
    it('should reject expired token')
    it('should reject invalid token')
    it('should extract user role from token')
    it('should extract permissions from token')
  })

  describe('Role-Based Access', () => {
    it('should allow provider full access to own notes')
    it('should allow provider access to shared notes')
    it('should restrict advisor to shared notes only')
    it('should filter data for advisor role')
    it('should restrict patient to own notes')
  })

  describe('Permission Checks', () => {
    it('should check read permissions')
    it('should check write permissions')
    it('should check share permissions')
    it('should check comment permissions')
  })

  describe('Data Filtering', () => {
    it('should filter data for advisor requests')
    it('should not filter data for provider requests')
    it('should apply patient restrictions')
  })
})
```

**Coverage Target:** All auth flows, 90%+ coverage

---

### 2.4 Notification Integration Tests

**File:** `tests/integration/notifications/notification-service.test.ts`

```typescript
describe('Notification Service Integration', () => {
  describe('Note Sharing Notifications', () => {
    it('should send notification when note shared')
    it('should include correct recipient')
    it('should include note summary')
    it('should create in-app notification')
    it('should send email if configured')
  })

  describe('Task Notifications', () => {
    it('should notify on task assignment')
    it('should notify on task completion')
    it('should notify on task updates')
  })

  describe('WebSocket Notifications', () => {
    it('should send real-time updates')
    it('should handle connection failures')
    it('should retry failed deliveries')
  })
})
```

**Coverage Target:** All notification types, 75%+ coverage

---

## 3. End-to-End Tests (Top Layer)

### 3.1 Critical User Flows

**File:** `tests/e2e/flows/provider-creates-note.spec.ts` ✅ **IMPLEMENTED**

> **Note:** Full implementation available in test file. Example below:

```typescript
describe('Provider Creates and Shares SOAP Note', () => {
  it('should complete full flow: create note, assign task, share with advisor', async () => {
    // 1. Provider logs in
    await page.goto('/login')
    await page.fill('#email', 'provider@lifepact.com')
    await page.fill('#password', 'password')
    await page.click('#login-button')
    
    // 2. Navigate to create note
    await page.click('#new-soap-note')
    await page.selectOption('#patient-select', 'patient-123')
    
    // 3. Fill SOAP sections
    await page.fill('#chief-complaint', 'Low energy')
    await page.fill('#history', 'Patient reports fatigue...')
    await page.fill('#vital-signs-bp', '120/80')
    await page.fill('#diagnosis', 'Hypogonadism')
    await page.fill('#treatment-plan', 'Testosterone 100mg weekly')
    
    // 4. Assign task
    await page.click('#add-task')
    await page.fill('#task-description', 'Provide injection training')
    await page.selectOption('#assign-to', 'advisor-456')
    await page.fill('#due-date', '2026-02-01')
    
    // 5. Share note
    await page.click('#share-note')
    await page.check('#share-with-advisor-456')
    await page.selectOption('#permissions', 'read,comment')
    
    // 6. Finalize note
    await page.click('#finalize-note')
    await page.waitForSelector('.success-message')
    
    // 7. Verify note created
    const noteId = await page.textContent('.note-id')
    expect(noteId).toBeTruthy()
    
    // 8. Verify notification sent
    // (Check notification service was called)
  })
})
```

---

**File:** `tests/e2e/flows/advisor-views-note.spec.ts`

```typescript
describe('Wellness Advisor Views Shared Note', () => {
  it('should view filtered note and complete task', async () => {
    // 1. Advisor logs in
    await page.goto('/login')
    await page.fill('#email', 'advisor@lifepact.com')
    await page.fill('#password', 'password')
    await page.click('#login-button')
    
    // 2. Check notifications
    await page.click('#notifications')
    await page.click('.notification-new-note')
    
    // 3. View SOAP note
    await page.waitForSelector('.soap-note-view')
    
    // 4. Verify filtered view
    // Should see status indicators, not exact values
    const labStatus = await page.textContent('.lab-status')
    expect(labStatus).toContain('below_optimal')
    expect(labStatus).not.toContain('350') // Exact value should be hidden
    
    // 5. View assigned task
    await page.click('#tasks')
    const task = await page.locator('.task-item').first()
    expect(await task.textContent()).toContain('injection training')
    
    // 6. Complete task
    await page.click('#task-complete')
    await page.fill('#completion-notes', 'Training completed successfully')
    await page.click('#submit-completion')
    
    // 7. Verify task marked complete
    await page.waitForSelector('.task-completed')
  })
})
```

---

**File:** `tests/e2e/flows/advisor-adds-notes.spec.ts`

```typescript
describe('Wellness Advisor Adds Notes', () => {
  it('should add notes to SOAP note subjective section', async () => {
    // 1. Advisor logs in and views shared note
    // ... (login steps)
    
    // 2. Navigate to add notes
    await page.click('#add-wellness-notes')
    
    // 3. Add notes
    await page.fill('#wellness-notes', 
      'Patient completed injection training. Reported feeling more confident.')
    
    // 4. Update task status
    await page.click('#update-task-status')
    await page.selectOption('#task-status', 'completed')
    
    // 5. Submit notes
    await page.click('#submit-notes')
    await page.waitForSelector('.success-message')
    
    // 6. Verify notes added
    const notes = await page.textContent('.wellness-advisor-notes')
    expect(notes).toContain('injection training')
    
    // 7. Verify provider notified
    // (Check notification was sent)
  })
})
```

---

**File:** `tests/e2e/flows/search-and-discovery.spec.ts`

```typescript
describe('Search and Discovery', () => {
  it('should search SOAP notes and filter by role', async () => {
    // 1. Provider logs in
    // ... (login steps)
    
    // 2. Search for notes
    await page.fill('#search-input', 'testosterone')
    await page.click('#search-button')
    
    // 3. Verify results
    const results = await page.locator('.search-result')
    expect(await results.count()).toBeGreaterThan(0)
    
    // 4. Filter by tags
    await page.click('#filter-by-tags')
    await page.check('#tag-hormone-optimization')
    await page.click('#apply-filters')
    
    // 5. Verify filtered results
    const filteredResults = await page.locator('.search-result')
    // Results should be filtered
    
    // 6. Click on result
    await results.first().click()
    await page.waitForSelector('.soap-note-view')
  })
})
```

---

**File:** `tests/e2e/flows/order-creation.spec.ts`

```typescript
describe('Automated Ordering from SOAP Note', () => {
  it('should create order from SOAP note medication', async () => {
    // 1. Provider creates SOAP note with medication
    // ... (create note with Testosterone Cypionate in plan)
    
    // 2. System detects medication
    // (Background process)
    
    // 3. Order created
    await page.goto('/orders')
    await page.waitForSelector('.order-item')
    
    // 4. Verify order details
    const order = await page.locator('.order-item').first()
    expect(await order.textContent()).toContain('Testosterone Cypionate')
    expect(await order.textContent()).toContain('pending')
    
    // 5. Verify order linked to SOAP note
    await order.click()
    const soapNoteLink = await page.locator('#soap-note-link')
    expect(soapNoteLink).toBeTruthy()
  })
})
```

---

### 3.2 Security & Compliance E2E Tests

**File:** `tests/e2e/security/access-control.spec.ts`

```typescript
describe('Security and Access Control', () => {
  it('should prevent unauthorized access', async () => {
    // 1. Try to access note without authentication
    const response = await page.goto('/api/v1/soap-notes/note-123')
    expect(response.status()).toBe(401)
  })
  
  it('should filter data for wellness advisor', async () => {
    // 1. Advisor views note
    // ... (login and view note)
    
    // 2. Verify sensitive data hidden
    const labValues = await page.locator('.lab-value-exact')
    expect(await labValues.count()).toBe(0)
    
    // 3. Verify status indicators shown
    const statusIndicators = await page.locator('.lab-status')
    expect(await statusIndicators.count()).toBeGreaterThan(0)
  })
  
  it('should log all access in audit trail', async () => {
    // 1. Provider views note
    // ... (view note)
    
    // 2. Check audit log
    const auditLog = await db.query(
      'SELECT * FROM access_logs WHERE soap_note_id = $1',
      ['note-123']
    )
    expect(auditLog.rows.length).toBeGreaterThan(0)
  })
})
```

---

## 4. Test Data & Fixtures

### 4.1 Test Data Factory

**File:** `tests/fixtures/soap-note-factory.ts`

```typescript
export class SoapNoteFactory {
  static createMinimalNote(overrides = {}) {
    return {
      patientId: 'patient-123',
      soap: {
        subjective: {
          chiefComplaint: 'Low energy',
          historyOfPresentIllness: 'Patient reports...'
        },
        objective: {
          vitalSigns: { bloodPressure: '120/80' },
          labResults: []
        },
        assessment: {
          diagnosis: ['Hypogonadism']
        },
        plan: {
          treatmentPlan: {
            medications: []
          }
        }
      },
      ...overrides
    }
  }
  
  static createNoteWithMedication() {
    return this.createMinimalNote({
      soap: {
        ...this.createMinimalNote().soap,
        plan: {
          treatmentPlan: {
            medications: [{
              name: 'Testosterone Cypionate',
              dosage: '100mg',
              frequency: 'weekly',
              route: 'IM injection'
            }]
          }
        }
      }
    })
  }
  
  static createNoteWithTask() {
    return this.createMinimalNote({
      soap: {
        ...this.createMinimalNote().soap,
        plan: {
          treatmentPlan: { medications: [] },
          followUp: {
            wellnessAdvisorTasks: [{
              task: 'Provide injection training',
              assignedTo: 'advisor-456',
              dueDate: '2026-02-01',
              priority: 'high'
            }]
          }
        }
      }
    })
  }
}
```

---

### 4.2 Database Seeders

**File:** `tests/fixtures/seeders/database-seeder.ts`

```typescript
export class DatabaseSeeder {
  static async seedUsers() {
    // Create test users (providers, advisors, patients)
  }
  
  static async seedPatients() {
    // Create test patients
  }
  
  static async seedSoapNotes() {
    // Create test SOAP notes
  }
  
  static async seedOrders() {
    // Create test orders
  }
  
  static async cleanup() {
    // Clean up test data
  }
}
```

---

## 5. Test Configuration

### 5.1 Test Environment Setup

**File:** `tests/config/test-config.ts`

```typescript
export const testConfig = {
  database: {
    host: process.env.TEST_DB_HOST || 'localhost',
    port: parseInt(process.env.TEST_DB_PORT || '5432'),
    database: process.env.TEST_DB_NAME || 'lifepact_test',
    user: process.env.TEST_DB_USER || 'test_user',
    password: process.env.TEST_DB_PASSWORD || 'test_password'
  },
  api: {
    baseUrl: process.env.TEST_API_URL || 'http://localhost:3000',
    timeout: 30000
  },
  auth: {
    testProviderToken: process.env.TEST_PROVIDER_TOKEN,
    testAdvisorToken: process.env.TEST_ADVISOR_TOKEN,
    testPatientToken: process.env.TEST_PATIENT_TOKEN
  },
  cleanup: {
    deleteTestData: true,
    resetDatabase: false // Set to true for full reset
  }
}
```

---

### 5.2 Test Coverage Requirements

**File:** `.nycrc.json` (or coverage config)

```json
{
  "check-coverage": true,
  "lines": 80,
  "functions": 80,
  "branches": 75,
  "statements": 80,
  "exclude": [
    "tests/**",
    "**/*.test.ts",
    "**/*.spec.ts",
    "**/migrations/**",
    "**/config/**"
  ],
  "reporter": ["text", "html", "lcov"],
  "report-dir": "coverage"
}
```

**Coverage Targets by Component:**
- **Access Control Service:** 95%+ (critical security)
- **Data Filter Service:** 90%+ (critical security)
- **SOAP Note Service:** 85%+
- **Task Service:** 85%+
- **Notification Service:** 80%+
- **Repositories:** 85%+
- **Validators:** 95%+
- **API Controllers:** 80%+

---

## 6. CI/CD Integration

### 6.1 GitHub Actions Workflow

**File:** `.github/workflows/test.yml`

```yaml
name: Test Suite

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main, develop ]

jobs:
  unit-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run test:unit
      - run: npm run test:coverage
      - uses: codecov/codecov-action@v3
        with:
          files: ./coverage/lcov.info

  integration-tests:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:14
        env:
          POSTGRES_PASSWORD: test_password
          POSTGRES_DB: lifepact_test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
      redis:
        image: redis:7
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run test:integration

  e2e-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run test:e2e
```

---

## 7. Test Execution Strategy

### 7.1 Pre-Commit Tests
- Run unit tests
- Run linter
- Run type checker

### 7.2 Pull Request Tests
- Run all unit tests
- Run integration tests
- Run code coverage check
- Run security scans

### 7.3 Pre-Merge Tests
- Run full test suite
- Run E2E tests
- Run performance tests
- Generate coverage report

### 7.4 Pre-Release Tests
- Run full test suite
- Run extended E2E tests
- Run load tests
- Run security audit
- Verify coverage thresholds

---

## 8. MVP Test Checklist

### Critical Path Tests (Must Pass)
- [ ] Provider can create SOAP note
- [ ] Provider can share note with advisor
- [ ] Advisor can view filtered note
- [ ] Advisor can add notes
- [ ] Advisor can complete tasks
- [ ] Provider can view advisor notes
- [ ] Access control enforces role-based filtering
- [ ] Audit logging captures all access
- [ ] Notifications sent correctly
- [ ] Search functionality works

### Security Tests (Must Pass)
- [ ] Authentication required for all endpoints
- [ ] Role-based access control enforced
- [ ] Data filtering works for advisors
- [ ] PHI not exposed inappropriately
- [ ] Audit logs created for all access
- [ ] Encryption in transit verified

### Integration Tests (Must Pass)
- [ ] Database operations work correctly
- [ ] API endpoints return correct responses
- [ ] Notifications delivered
- [ ] Task creation from SOAP notes
- [ ] Order creation from SOAP notes (if implemented)

### E2E Tests (Must Pass)
- [ ] Complete provider workflow
- [ ] Complete advisor workflow
- [ ] Search and discovery flow
- [ ] Error handling flows

---

## 9. Test Metrics & Reporting

### Key Metrics
- **Test Coverage:** Target 80%+ overall
- **Test Execution Time:** < 10 minutes for full suite
- **Flaky Test Rate:** < 1%
- **Test Failure Rate:** < 5%
- **Critical Path Pass Rate:** 100%

### Reporting
- Generate HTML coverage reports
- Track test execution trends
- Monitor flaky tests
- Report on test performance
- Track bug detection rate

---

## 10. Test Maintenance

### Regular Tasks
- Review and update tests weekly
- Remove obsolete tests
- Refactor duplicate test code
- Update test data as needed
- Monitor test execution time
- Address flaky tests immediately

### Test Review Process
- Code review for all test changes
- Regular test suite review
- Coverage analysis
- Performance optimization
- Documentation updates

---

This test plan provides comprehensive coverage following the test pyramid approach, ensuring the MVP is thoroughly tested before UAT.
