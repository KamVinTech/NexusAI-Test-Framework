import { test, expect } from '@playwright/test';

test.describe('Myntra AI Self-Healing Demo', () => {
  
  test.beforeEach(async ({ page }) => {
    // Set longer timeout for navigation
    page.setDefaultTimeout(30000);
    page.setDefaultNavigationTimeout(60000);
  });

  test('AI Demo: Search with multiple locator strategies', async ({ page }) => {
    await page.goto('https://www.myntra.com', { waitUntil: 'domcontentloaded' });
    
    // Wait for page to be interactive
    await page.waitForTimeout(3000);
    
    // Try multiple strategies to find search box
    const searchStrategies = [
      'input[placeholder*="Search"]',
      'input[class*="search"]',
      'input[type="text"]',
      '.desktop-searchBar input'
    ];
    
    let searchBox = null;
    for (const selector of searchStrategies) {
      try {
        searchBox = page.locator(selector).first();
        await searchBox.waitFor({ state: 'visible', timeout: 5000 });
        console.log(`✓ Found search box with: ${selector}`);
        break;
      } catch (e) {
        console.log(`✗ Failed with: ${selector}`);
      }
    }
    
    if (searchBox) {
      await searchBox.fill('shirts');
      await page.keyboard.press('Enter');
      await page.waitForTimeout(2000);
      console.log('✓ Search completed successfully');
    }
  });

  test('AI Demo: Navigation with fallback strategies', async ({ page }) => {
    await page.goto('https://www.myntra.com', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);
    
    // Try to find and click Men category with multiple strategies
    const menLinkStrategies = [
      'a[href*="/shop/men"]',
      'text="Men"',
      '[data-group="men"]',
      'a:has-text("Men")'
    ];
    
    for (const selector of menLinkStrategies) {
      try {
        const link = page.locator(selector).first();
        await link.waitFor({ state: 'visible', timeout: 5000 });
        await link.click({ timeout: 5000 });
        console.log(`✓ Clicked Men link with: ${selector}`);
        await page.waitForTimeout(2000);
        break;
      } catch (e) {
        console.log(`✗ Failed to click with: ${selector}`);
      }
    }
  });

  test('AI Demo: Smart waiting and element detection', async ({ page }) => {
    await page.goto('https://www.myntra.com', { waitUntil: 'domcontentloaded' });
    
    // Wait for critical elements with smart strategies
    const criticalElements = [
      { name: 'Header', selectors: ['header', '[class*="header"]', 'nav'] },
      { name: 'Logo', selectors: ['img[alt*="Myntra"]', '.logo', '[class*="logo"]'] },
      { name: 'Search', selectors: ['input[placeholder*="Search"]', 'input[type="text"]'] }
    ];
    
    for (const element of criticalElements) {
      let found = false;
      for (const selector of element.selectors) {
        try {
          await page.locator(selector).first().waitFor({ 
            state: 'visible', 
            timeout: 10000 
          });
          console.log(`✓ Found ${element.name} with: ${selector}`);
          found = true;
          break;
        } catch (e) {
          console.log(`✗ ${element.name} not found with: ${selector}`);
        }
      }
      
      if (!found) {
        console.log(`⚠ Warning: ${element.name} not found with any strategy`);
      }
    }
  });

  test('AI Demo: Product search with retry logic', async ({ page }) => {
    await page.goto('https://www.myntra.com', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);
    
    // Search with retry
    const maxRetries = 3;
    let searchSuccess = false;
    
    for (let i = 0; i < maxRetries && !searchSuccess; i++) {
      try {
        const searchBox = page.locator('input[placeholder*="Search"]').first();
        await searchBox.waitFor({ state: 'visible', timeout: 10000 });
        await searchBox.click();
        await searchBox.fill('tshirt');
        await page.keyboard.press('Enter');
        await page.waitForTimeout(3000);
        
        // Check if URL changed or results appeared
        const currentUrl = page.url();
        if (currentUrl.includes('search') || currentUrl.includes('tshirt')) {
          searchSuccess = true;
          console.log(`✓ Search successful on attempt ${i + 1}`);
        }
      } catch (e) {
        console.log(`✗ Search attempt ${i + 1} failed, retrying...`);
        await page.waitForTimeout(1000);
      }
    }
    
    expect(searchSuccess).toBe(true);
  });

  test('AI Demo: Graceful failure handling', async ({ page }) => {
    await page.goto('https://www.myntra.com', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);
    
    // Test non-existent element with proper error handling
    const nonExistentSelectors = [
      '#definitely-not-there',
      '.this-class-does-not-exist',
      '[data-testid="fake-element"]'
    ];
    
    for (const selector of nonExistentSelectors) {
      const exists = await page.locator(selector).count();
      console.log(`${selector}: ${exists > 0 ? 'Found' : 'Not found (expected)'}`);
      expect(exists).toBe(0);
    }
    
    console.log('✓ Graceful failure handling working correctly');
  });
});
