import { test, expect } from '@playwright/test';

test.describe('Wellness Advisor Views Shared Note - E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
  });

  test('should view filtered note and complete task', async ({ page }) => {
    // 1. Advisor logs in
    await page.fill('#email', 'advisor@lifepact.com');
    await page.fill('#password', 'password');
    await page.click('#login-button');
    await page.waitForURL('**/dashboard');

    // 2. Check notifications
    await page.click('#notifications');
    const notificationCount = await page.locator('.notification-item').count();
    expect(notificationCount).toBeGreaterThan(0);

    // Click on new note notification
    await page.click('.notification-new-note:first-child');
    await page.waitForSelector('.soap-note-view');

    // 3. Verify filtered view
    // Should see status indicators, not exact values
    const labStatus = await page.textContent('.lab-status');
    expect(labStatus).toContain('below_optimal');
    
    // Should NOT see exact lab value
    const exactValue = await page.locator('.lab-value-exact');
    expect(await exactValue.count()).toBe(0);

    // Should see general assessment
    const assessment = await page.textContent('.assessment-general');
    expect(assessment).toBeTruthy();

    // Should NOT see detailed diagnosis codes
    const diagnosisCodes = await page.locator('.diagnosis-code');
    expect(await diagnosisCodes.count()).toBe(0);

    // 4. View assigned tasks
    await page.click('#tasks');
    const taskItems = await page.locator('.task-item');
    expect(await taskItems.count()).toBeGreaterThan(0);

    const firstTask = taskItems.first();
    expect(await firstTask.textContent()).toContain('injection training');

    // 5. Complete task
    await page.click('#task-complete');
    await page.fill('#completion-notes', 'Training completed successfully. Patient demonstrated proper technique.');
    await page.click('#submit-completion');

    // 6. Verify task marked complete
    await page.waitForSelector('.task-completed');
    const taskStatus = await page.textContent('.task-status');
    expect(taskStatus).toContain('completed');
  });

  test('should see only shared notes in dashboard', async ({ page }) => {
    await page.fill('#email', 'advisor@lifepact.com');
    await page.fill('#password', 'password');
    await page.click('#login-button');
    await page.waitForURL('**/dashboard');

    // Navigate to notes
    await page.click('#shared-notes');

    // Should only see notes shared with this advisor
    const notes = await page.locator('.note-item');
    const noteCount = await notes.count();

    // Verify all visible notes are shared
    for (let i = 0; i < noteCount; i++) {
      const note = notes.nth(i);
      const sharedBadge = note.locator('.shared-badge');
      await expect(sharedBadge).toBeVisible();
    }
  });

  test('should not see unshared notes', async ({ page }) => {
    await page.fill('#email', 'advisor@lifepact.com');
    await page.fill('#password', 'password');
    await page.click('#login-button');
    await page.waitForURL('**/dashboard');

    // Try to access unshared note directly via URL
    const response = await page.goto('/soap-notes/unshared-note-id');
    
    // Should be denied access
    await expect(page.locator('.error-message')).toContainText('403');
  });

  test('should see assigned tasks in task dashboard', async ({ page }) => {
    await page.fill('#email', 'advisor@lifepact.com');
    await page.fill('#password', 'password');
    await page.click('#login-button');
    await page.waitForURL('**/dashboard');

    // Navigate to task dashboard
    await page.click('#task-dashboard');

    // Should see assigned tasks
    const tasks = await page.locator('.task-item');
    expect(await tasks.count()).toBeGreaterThan(0);

    // Tasks should show due dates and priorities
    const firstTask = tasks.first();
    expect(await firstTask.locator('.due-date').textContent()).toBeTruthy();
    expect(await firstTask.locator('.priority').textContent()).toBeTruthy();
  });
});
