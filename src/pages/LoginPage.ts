/**
 * Login Page Object
 * 
 * Purpose: Page object for login functionality with AI-enhanced locators
 * Features:
 * - Self-healing login form interactions
 * - Comprehensive login validation and error handling
 * - Remember me functionality and form clearing
 * - Enhanced error message retrieval
 * 
 * Usage: const loginPage = new LoginPage(page); await loginPage.login(email, password);
 */

import { Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  // Locators with descriptions for AI healing
  private readonly usernameInput = '#username';
  private readonly passwordInput = '#password';
  private readonly loginButton = '#login-button';
  private readonly errorMessage = '.error-message';
  private readonly forgotPasswordLink = 'a[href*="forgot"]';
  private readonly rememberMeCheckbox = '#remember-me';

  constructor(page: Page) {
    super(page);
  }

  /**
   * Navigate to login page
   */
  async navigateToLogin(): Promise<void> {
    await this.navigateTo('/login');
    await this.waitForPageLoad();
  }

  /**
   * Perform login with enhanced error handling
   */
  async login(username: string, password: string, rememberMe: boolean = false): Promise<void> {
    this.logger.info(`Logging in with username: ${username}`);
    
    try {
      await this.fill(this.usernameInput, username, 'Username input field');
      await this.fill(this.passwordInput, password, 'Password input field');
      
      if (rememberMe) {
        await this.click(this.rememberMeCheckbox, 'Remember me checkbox');
      }
      
      await this.click(this.loginButton, 'Login submit button');
      
      // Wait for navigation or error
      await Promise.race([
        this.waitForUrlChange(),
        this.waitForElement(this.errorMessage, 'Error message', 3000)
      ]);
      
      this.logger.info('Login attempt completed');
    } catch (error) {
      this.logger.error('Login failed', error);
      throw error;
    }
  }

  /**
   * Check if login was successful
   */
  async isLoginSuccessful(): Promise<boolean> {
    try {
      const currentUrl = this.getCurrentUrl();
      return !currentUrl.includes('/login');
    } catch (error) {
      return false;
    }
  }

  /**
   * Get error message if login failed
   */
  async getErrorMessage(): Promise<string | null> {
    try {
      if (await this.isVisible(this.errorMessage, 'Error message')) {
        return await this.getText(this.errorMessage, 'Error message');
      }
      return null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Click forgot password link
   */
  async clickForgotPassword(): Promise<void> {
    await this.click(this.forgotPasswordLink, 'Forgot password link');
  }

  /**
   * Validate login form is displayed
   */
  async validateLoginForm(): Promise<void> {
    await this.assertElementVisible(this.usernameInput, 'Username input field');
    await this.assertElementVisible(this.passwordInput, 'Password input field');
    await this.assertElementVisible(this.loginButton, 'Login button');
  }

  /**
   * Clear login form
   */
  async clearForm(): Promise<void> {
    await this.fill(this.usernameInput, '', 'Username input field');
    await this.fill(this.passwordInput, '', 'Password input field');
  }
}