import { test, expect } from '@playwright/test';

test.describe('Myntra AI Integration Tests', () => {
  test('should load Myntra home page and validate core elements', async ({ page }) => {
    
    await page.goto('https://www.myntra.com');
    
    // Positive validations
    await expect(page).toHaveTitle(/Myntra/);
    await expect(page.locator('[data-testid="header"]')).toBeVisible();
    await expect(page.locator('input[placeholder*="Search"]')).toBeVisible();
    
    // Test search functionality
    await page.fill('input[placeholder*="Search"]', 'shirts');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/search/);
  });

  test('should handle navigation and AI locator healing', async ({ page }) => {
    await page.goto('https://www.myntra.com');
    
    // Test navigation with potential locator changes
    try {
      await page.click('text=Men', { timeout: 5000 });
      await expect(page).toHaveURL(/shop\/men/);
    } catch (error) {
      // AI should heal broken locators
      await page.click('[data-group="men"]');
    }
    
    // Validate category page loaded
    await expect(page.locator('h1')).toBeVisible();
  });

  test('should test negative scenarios and error handling', async ({ page }) => {
    await page.goto('https://www.myntra.com');
    
    // Negative test - click non-existent element
    const nonExistent = page.locator('#definitely-not-there');
    await expect(nonExistent).not.toBeVisible();
    
    // Test invalid search
    await page.fill('input[placeholder*="Search"]', '!@#$%^&*()');
    await page.keyboard.press('Enter');
    
    // Should handle gracefully
    await expect(page).toHaveURL(/search/);
  });

  test('should validate product interactions with AI analysis', async ({ page }) => {
    await page.goto('https://www.myntra.com');
    
    // Search for products
    await page.fill('input[placeholder*="Search"]', 'tshirt');
    await page.keyboard.press('Enter');
    await page.waitForLoadState('networkidle');
    
    // Try to click first product - may need AI healing
    try {
      await page.locator('.product-base').first().click({ timeout: 3000 });
    } catch (error) {
      // Expected failure for AI analysis
      expect((error as Error).message).toContain('Locator');
    }
    
    // Validate we're still on search page
    await expect(page).toHaveURL(/search/);
  });

  test('should test form validation and error states', async ({ page }) => {
    await page.goto('https://www.myntra.com');
    
    // Try to access wishlist without login
    try {
      await page.click('[data-testid="wishlist"]', { timeout: 2000 });
    } catch (error) {
      // May not exist or require login
      console.log('Wishlist requires authentication');
    }
    
    // Test empty search
    await page.fill('input[placeholder*="Search"]', '');
    await page.keyboard.press('Enter');
    
    // Should stay on home page or show validation
    await expect(page.locator('input[placeholder*="Search"]')).toBeVisible();
  });
});