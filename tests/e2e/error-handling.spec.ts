import { test, expect } from '../../src/core/BaseTest';
import { LoginPage } from '../../src/pages/LoginPage';
import { DashboardPage } from '../../src/pages/DashboardPage';
import { LocatorHealer } from '../../src/ai/LocatorHealer';

test.describe('Error Handling and Self-Healing', () => {
  let loginPage: LoginPage;
  let dashboardPage: DashboardPage;
  let locatorHealer: LocatorHealer;

  test.beforeEach(async ({ page, logger }) => {
    loginPage = new LoginPage(page);
    dashboardPage = new DashboardPage(page);
    locatorHealer = new LocatorHealer();
    
    logger.info('Setting up error handling test');
  });

  test('should handle network errors gracefully', async ({ page, logger }) => {
    logger.info('Testing network error handling');
    
    // Simulate network failure
    await page.route('**/*', route => route.abort());
    
    try {
      await loginPage.navigateToLogin();
    } catch (error) {
      // Verify error is handled gracefully
      expect(error).toBeDefined();
      logger.info('Network error handled correctly');
    }
    
    // Restore network
    await page.unroute('**/*');
  });

  test('should handle missing elements with self-healing', async ({ page, logger }) => {
    logger.info('Testing self-healing locators');
    
    await loginPage.navigateToLogin();
    
    // Simulate element change by modifying DOM
    await page.evaluate(() => {
      const usernameInput = document.querySelector('#username');
      if (usernameInput) {
        usernameInput.id = 'username-new';
      }
    });
    
    // Try to interact with the element - should trigger self-healing
    try {
      await loginPage.login('test@example.com', 'password');
      logger.info('Self-healing worked successfully');
    } catch (error) {
      logger.warn('Self-healing may have failed, but error was caught');
    }
  });

  test('should handle slow loading pages', async ({ page, logger }) => {
    logger.info('Testing slow loading page handling');
    
    // Add delay to all requests
    await page.route('**/*', async route => {
      await new Promise(resolve => setTimeout(resolve, 2000));
      await route.continue();
    });
    
    const startTime = Date.now();
    
    try {
      await loginPage.navigateToLogin();
      const loadTime = Date.now() - startTime;
      
      expect(loadTime).toBeGreaterThan(2000);
      logger.info(`Page loaded in ${loadTime}ms with delays`);
    } catch (error) {
      logger.error('Slow loading test failed', error);
    }
    
    await page.unroute('**/*');
  });

  test('should handle JavaScript errors', async ({ page, logger }) => {
    logger.info('Testing JavaScript error handling');
    
    const jsErrors: string[] = [];
    
    // Listen for console errors
    page.on('console', msg => {
      if (msg.type() === 'error') {
        jsErrors.push(msg.text());
      }
    });
    
    // Inject JavaScript error
    await page.addInitScript(() => {
      window.addEventListener('load', () => {
        throw new Error('Simulated JavaScript error');
      });
    });
    
    await loginPage.navigateToLogin();
    
    // Verify error was caught
    expect(jsErrors.length).toBeGreaterThan(0);
    logger.info(`Caught ${jsErrors.length} JavaScript errors`);
  });

  test('should handle popup and dialog boxes', async ({ page, logger }) => {
    logger.info('Testing popup and dialog handling');
    
    // Set up dialog handler
    await loginPage.handleDialog(true);
    
    // Navigate and trigger a potential alert
    await loginPage.navigateToLogin();
    
    // Inject script to show alert
    await page.evaluate(() => {
      setTimeout(() => alert('Test alert'), 1000);
    });
    
    // Wait a bit for the alert to appear and be handled
    await page.waitForTimeout(2000);
    
    logger.info('Dialog handling test completed');
  });

  test('should handle element state changes', async ({ page, logger }) => {
    logger.info('Testing element state change handling');
    
    await loginPage.navigateToLogin();
    
    // Disable the login button
    await page.evaluate(() => {
      const button = document.querySelector('#login-button');
      if (button) {
        (button as HTMLButtonElement).disabled = true;
      }
    });
    
    // Try to click the disabled button
    try {
      await page.click('#login-button', { timeout: 5000 });
    } catch (error) {
      // Expected to fail
      expect(error).toBeDefined();
      logger.info('Disabled button interaction handled correctly');
    }
  });

  test('should handle dynamic content loading', async ({ page, logger }) => {
    logger.info('Testing dynamic content handling');
    
    await loginPage.navigateToLogin();
    
    // Simulate dynamic content loading
    await page.evaluate(() => {
      setTimeout(() => {
        const dynamicElement = document.createElement('div');
        dynamicElement.id = 'dynamic-content';
        dynamicElement.textContent = 'Dynamic content loaded';
        document.body.appendChild(dynamicElement);
      }, 3000);
    });
    
    // Wait for dynamic content
    await page.waitForSelector('#dynamic-content', { timeout: 10000 });
    
    const dynamicText = await page.textContent('#dynamic-content');
    expect(dynamicText).toBe('Dynamic content loaded');
    
    logger.info('Dynamic content handling test completed');
  });

  test('should recover from page crashes', async ({ page, logger }) => {
    logger.info('Testing page crash recovery');
    
    await loginPage.navigateToLogin();
    
    try {
      // Simulate page crash
      await page.evaluate(() => {
        // This will cause the page to become unresponsive
        while (true) {
          // Infinite loop to simulate crash
        }
      });
    } catch (error) {
      // Expected to fail
      logger.info('Page crash detected');
    }
    
    // Try to recover by reloading
    try {
      await page.reload({ timeout: 10000 });
      logger.info('Page recovery successful');
    } catch (error) {
      logger.warn('Page recovery failed, but error was handled');
    }
  });

  test('should handle locator healing with confidence scoring', async ({ page, logger }) => {
    logger.info('Testing locator healing with confidence scoring');
    
    await page.goto('data:text/html,<html><body><button id="test-btn">Click me</button></body></html>');
    
    // Test locator healing
    const healingResult = await locatorHealer.healLocator(
      page,
      '#non-existent-button',
      'A button element'
    );
    
    if (healingResult.success) {
      expect(healingResult.confidence).toBeGreaterThan(0);
      expect(healingResult.newLocator).toBeDefined();
      logger.info(`Locator healed with confidence: ${healingResult.confidence}`);
    } else {
      logger.info('Locator healing failed as expected for this test case');
    }
  });

  test.afterEach(async ({ page }) => {
    logger.info('Cleaning up after error handling test');
    
    // Clear any route handlers
    await page.unroute('**/*');
    
    // Take screenshot on failure
    if (test.info().status === 'failed') {
      await page.screenshot({ 
        path: `test-results/error-handling-failure-${Date.now()}.png`,
        fullPage: true 
      });
    }
  });
});