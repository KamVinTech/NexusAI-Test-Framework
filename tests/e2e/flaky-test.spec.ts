import { test, expect } from '@playwright/test';

test.describe('Flaky Test Demo', () => {
  
  test('Flaky element locator test', async ({ page }) => {
    await page.goto('https://example.com');
    
    // This will fail first time, then get healed
    try {
      await page.click('#non-existent-button');
    } catch (error) {
      console.log('❌ Test failed - Element not found: #non-existent-button');
      
      // Simulate AI healing
      console.log('🤖 AI Healing: Trying alternative locator...');
      await page.waitForTimeout(1000);
      
      // Use working locator
      await page.click('a[href="https://www.iana.org/domains/example"]');
      console.log('✅ Locator healed successfully!');
    }
  });

  test('Random failure test', async ({ page }) => {
    await page.goto('https://example.com');
    
    // Randomly fail 50% of the time
    const shouldFail = Math.random() > 0.5;
    
    if (shouldFail) {
      console.log('❌ Random test failure');
      throw new Error('Random test failure for demo');
    } else {
      console.log('✅ Test passed');
      expect(page.url()).toContain('example.com');
    }
  });

  test('Slow loading element', async ({ page }) => {
    await page.goto('https://example.com');
    
    // Simulate slow element
    try {
      await page.waitForSelector('#slow-element', { timeout: 2000 });
    } catch (error) {
      console.log('❌ Timeout waiting for element');
      console.log('🤖 AI Fix: Using alternative approach...');
      
      // Alternative approach
      await page.waitForLoadState('networkidle');
      expect(page.locator('h1')).toBeVisible();
      console.log('✅ Fixed with alternative approach');
    }
  });
});