import { test, expect } from '@playwright/test';

test.describe('Provider Creates and Shares SOAP Note - E2E', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to login page
    await page.goto('/login');
  });

  test('should complete full flow: create note, assign task, share with advisor', async ({ page }) => {
    // 1. Provider logs in
    await page.fill('#email', 'provider@lifepact.com');
    await page.fill('#password', 'password');
    await page.click('#login-button');
    await page.waitForURL('**/dashboard');

    // 2. Navigate to create note
    await page.click('#new-soap-note');
    await page.waitForSelector('#patient-select');
    await page.selectOption('#patient-select', 'patient-123');

    // 3. Fill SOAP sections
    // Subjective
    await page.fill('#chief-complaint', 'Low energy and decreased libido');
    await page.fill('#history-of-present-illness', 'Patient reports 6 months of progressive fatigue...');
    await page.fill('#patient-concerns', 'Concerned about hormone levels');

    // Objective
    await page.fill('#vital-signs-bp', '120/80');
    await page.fill('#vital-signs-hr', '72');
    await page.fill('#vital-signs-temp', '98.6');
    await page.fill('#vital-signs-weight', '180');
    await page.fill('#vital-signs-height', '70');

    // Add lab result
    await page.click('#add-lab-result');
    await page.fill('#lab-test-name', 'Total Testosterone');
    await page.fill('#lab-value', '350');
    await page.selectOption('#lab-unit', 'ng/dL');
    await page.fill('#lab-reference-range', '300-1000');
    await page.fill('#lab-date', '2026-01-20');

    // Assessment
    await page.fill('#diagnosis', 'Hypogonadism');
    await page.fill('#clinical-impression', 'Low testosterone consistent with symptoms');

    // Plan
    await page.click('#add-medication');
    await page.fill('#medication-name', 'Testosterone Cypionate');
    await page.fill('#medication-dosage', '100mg');
    await page.selectOption('#medication-frequency', 'weekly');
    await page.selectOption('#medication-route', 'IM injection');

    // 4. Assign task
    await page.click('#add-task');
    await page.fill('#task-description', 'Provide injection training');
    await page.selectOption('#assign-to', 'advisor-456');
    await page.fill('#due-date', '2026-02-01');
    await page.selectOption('#task-priority', 'high');

    // 5. Share note
    await page.click('#share-note');
    await page.check('#share-with-advisor-456');
    await page.selectOption('#permissions', 'read,comment');

    // 6. Finalize note
    await page.click('#finalize-note');
    await page.waitForSelector('.success-message', { timeout: 10000 });

    // 7. Verify note created
    const noteId = await page.textContent('.note-id');
    expect(noteId).toBeTruthy();

    // 8. Verify note status
    const status = await page.textContent('.note-status');
    expect(status).toContain('final');

    // 9. Verify sharing
    const sharedWith = await page.textContent('.shared-with');
    expect(sharedWith).toContain('advisor-456');

    // 10. Verify task created
    const taskSection = await page.locator('.task-item');
    expect(await taskSection.count()).toBeGreaterThan(0);
  });

  test('should validate required fields before submission', async ({ page }) => {
    await page.fill('#email', 'provider@lifepact.com');
    await page.fill('#password', 'password');
    await page.click('#login-button');
    await page.waitForURL('**/dashboard');

    await page.click('#new-soap-note');
    await page.selectOption('#patient-select', 'patient-123');

    // Try to submit without filling required fields
    await page.click('#finalize-note');

    // Should show validation errors
    const errorMessage = await page.textContent('.error-message');
    expect(errorMessage).toContain('required');
  });

  test('should save as draft and allow later editing', async ({ page }) => {
    await page.fill('#email', 'provider@lifepact.com');
    await page.fill('#password', 'password');
    await page.click('#login-button');
    await page.waitForURL('**/dashboard');

    await page.click('#new-soap-note');
    await page.selectOption('#patient-select', 'patient-123');
    await page.fill('#chief-complaint', 'Test complaint');

    // Save as draft
    await page.click('#save-draft');
    await page.waitForSelector('.success-message');

    // Verify draft saved
    const status = await page.textContent('.note-status');
    expect(status).toContain('draft');

    // Navigate back and edit
    await page.click('#my-notes');
    await page.click('.draft-note:first-child');
    await page.fill('#chief-complaint', 'Updated complaint');
    await page.click('#save-draft');

    // Verify update
    const updatedComplaint = await page.inputValue('#chief-complaint');
    expect(updatedComplaint).toBe('Updated complaint');
  });
});
