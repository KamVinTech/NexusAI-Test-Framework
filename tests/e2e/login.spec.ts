import { test, expect } from '../../src/core/BaseTest';
import { LoginPage } from '../../src/pages/LoginPage';
import { DashboardPage } from '../../src/pages/DashboardPage';

test.describe('Login Functionality', () => {
  let loginPage: LoginPage;
  let dashboardPage: DashboardPage;

  test.beforeEach(async ({ page, logger }) => {
    loginPage = new LoginPage(page);
    dashboardPage = new DashboardPage(page);
    
    logger.info('Starting login test setup');
    await loginPage.navigateToLogin();
  });

  test('should login successfully with valid credentials', async ({ page, logger }) => {
    logger.info('Testing successful login');
    
    // Validate login form is present
    await loginPage.validateLoginForm();
    
    // Perform login
    await loginPage.login('testuser@example.com', 'password123');
    
    // Verify successful login
    expect(await loginPage.isLoginSuccessful()).toBe(true);
    
    // Validate dashboard is loaded
    await dashboardPage.validateDashboardLoaded();
    
    // Verify welcome message
    const welcomeMessage = await dashboardPage.getWelcomeMessage();
    expect(welcomeMessage).toContain('Welcome');
    
    logger.info('Login test completed successfully');
  });

  test('should show error message with invalid credentials', async ({ page, logger }) => {
    logger.info('Testing login with invalid credentials');
    
    // Attempt login with invalid credentials
    await loginPage.login('invalid@example.com', 'wrongpassword');
    
    // Verify login failed
    expect(await loginPage.isLoginSuccessful()).toBe(false);
    
    // Check for error message
    const errorMessage = await loginPage.getErrorMessage();
    expect(errorMessage).toBeTruthy();
    expect(errorMessage).toContain('Invalid');
    
    logger.info('Invalid credentials test completed');
  });

  test('should handle empty credentials', async ({ page, logger }) => {
    logger.info('Testing login with empty credentials');
    
    // Attempt login with empty credentials
    await loginPage.login('', '');
    
    // Verify login failed
    expect(await loginPage.isLoginSuccessful()).toBe(false);
    
    // Should remain on login page
    expect(page.url()).toContain('/login');
    
    logger.info('Empty credentials test completed');
  });

  test('should navigate to forgot password page', async ({ page, logger }) => {
    logger.info('Testing forgot password navigation');
    
    // Click forgot password link
    await loginPage.clickForgotPassword();
    
    // Verify navigation to forgot password page
    await page.waitForURL('**/forgot-password');
    expect(page.url()).toContain('forgot-password');
    
    logger.info('Forgot password navigation test completed');
  });

  test('should remember login when checkbox is checked', async ({ page, logger }) => {
    logger.info('Testing remember me functionality');
    
    // Login with remember me checked
    await loginPage.login('testuser@example.com', 'password123', true);
    
    // Verify successful login
    expect(await loginPage.isLoginSuccessful()).toBe(true);
    
    // Check if remember me cookie/storage is set
    const localStorage = await page.evaluate(() => window.localStorage.getItem('rememberMe'));
    expect(localStorage).toBeTruthy();
    
    logger.info('Remember me test completed');
  });

  test('should clear form when clear button is used', async ({ page, logger }) => {
    logger.info('Testing form clearing functionality');
    
    // Fill form with test data
    await loginPage.login('test@example.com', 'testpass');
    
    // Clear the form
    await loginPage.clearForm();
    
    // Verify form is cleared
    const usernameValue = await page.inputValue('#username');
    const passwordValue = await page.inputValue('#password');
    
    expect(usernameValue).toBe('');
    expect(passwordValue).toBe('');
    
    logger.info('Form clearing test completed');
  });

  test.afterEach(async ({ page }) => {
    logger.info('Cleaning up after test');
    
    // Take screenshot on failure
    if (test.info().status === 'failed') {
      await page.screenshot({ 
        path: `test-results/login-failure-${Date.now()}.png`,
        fullPage: true 
      });
    }
  });
});