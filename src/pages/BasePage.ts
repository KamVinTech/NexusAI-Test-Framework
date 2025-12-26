/**
 * Enhanced Base Page Object
 * 
 * Purpose: Foundation page object with AI-powered self-healing capabilities
 * Features:
 * - Self-healing locators that automatically fix broken selectors
 * - Enhanced interaction methods with retry logic and validation
 * - Comprehensive error handling and recovery mechanisms
 * - Built-in logging and screenshot capabilities
 * 
 * Usage: Extend this class for all page objects to inherit AI capabilities
 */

import { Page, Locator, expect } from '@playwright/test';
import { Logger } from '../core/Logger';
import { LocatorHealer } from '../ai/LocatorHealer';
import { ConfigManager } from '../core/ConfigManager';

export abstract class BasePage {
  protected page: Page;
  protected logger: Logger;
  protected locatorHealer: LocatorHealer;
  protected config: ConfigManager;

  constructor(page: Page) {
    this.page = page;
    this.logger = new Logger(this.constructor.name);
    this.locatorHealer = new LocatorHealer();
    this.config = ConfigManager.getInstance();
  }

  /**
   * Enhanced locator method with self-healing capabilities
   */
  protected async getLocator(selector: string, description?: string): Promise<Locator> {
    const locator = this.page.locator(selector);
    const retryConfig = this.config.getLocatorRetryConfig();
    const maxRetries = retryConfig.maxRetries;
    const retryDelay = retryConfig.retryDelay;
    
    // Try with retries first
    for (let i = 0; i < maxRetries; i++) {
      try {
        await locator.waitFor({ 
          timeout: 15000,
          state: 'visible'
        });
        return locator;
      } catch (error) {
        if (i < maxRetries - 1) {
          this.logger.debug(`Retry ${i + 1}/${maxRetries} for locator: ${selector}`);
          await this.page.waitForTimeout(retryDelay);
        }
      }
    }
    
    // If retries failed, try AI healing
    this.logger.warn(`Locator failed after retries: ${selector}. Attempting AI healing...`);
    
    if (this.config.getAIConfig().enableSelfHealing) {
      const healingResult = await this.locatorHealer.healLocator(
        this.page,
        selector,
        description
      );
      
      if (healingResult.success && healingResult.newLocator) {
        this.logger.info(`Locator healed: ${selector} -> ${healingResult.newLocator}`);
        return this.page.locator(healingResult.newLocator);
      }
    }
    
    // Final attempt with original locator
    return locator;
  }

  /**
   * Navigate to a URL with enhanced error handling
   */
  async navigateTo(url: string): Promise<void> {
    this.logger.info(`Navigating to: ${url}`);
    
    try {
      await this.page.goto(url, {
        waitUntil: 'networkidle',
        timeout: this.config.getTimeout('navigation')
      });
      
      await this.waitForPageLoad();
      this.logger.info(`Successfully navigated to: ${url}`);
    } catch (error) {
      this.logger.error(`Navigation failed for: ${url}`, error);
      throw error;
    }
  }

  /**
   * Wait for page to be fully loaded
   */
  async waitForPageLoad(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForLoadState('domcontentloaded');
  }

  /**
   * Enhanced click with retry and healing
   */
  async click(selector: string, description?: string): Promise<void> {
    const locator = await this.getLocator(selector, description);
    
    try {
      // Wait for element to be stable and actionable
      await locator.waitFor({ state: 'visible', timeout: this.config.getTimeout('action') });
      await this.page.waitForTimeout(500); // Stability wait
      
      await locator.click({
        timeout: this.config.getTimeout('action'),
        force: false // Ensure element is actually clickable
      });
      
      this.logger.debug(`Clicked: ${selector}`);
    } catch (error) {
      this.logger.error(`Click failed for: ${selector}`, error);
      throw error;
    }
  }

  /**
   * Enhanced fill with validation
   */
  async fill(selector: string, value: string, description?: string): Promise<void> {
    const locator = await this.getLocator(selector, description);
    
    try {
      // Wait for element to be ready
      await locator.waitFor({ state: 'visible', timeout: this.config.getTimeout('action') });
      await this.page.waitForTimeout(300);
      
      // Clear first, then fill
      await locator.clear({ timeout: this.config.getTimeout('action') });
      await locator.fill(value, {
        timeout: this.config.getTimeout('action')
      });
      
      // Verify the value was entered correctly
      await this.page.waitForTimeout(200);
      const actualValue = await locator.inputValue();
      if (actualValue !== value) {
        this.logger.warn(`Fill verification failed. Expected: ${value}, Actual: ${actualValue}`);
        // Retry once
        await locator.clear();
        await locator.fill(value);
      }
      
      this.logger.debug(`Filled: ${selector} with: ${value}`);
    } catch (error) {
      this.logger.error(`Fill failed for: ${selector}`, error);
      throw error;
    }
  }

  /**
   * Enhanced text retrieval
   */
  async getText(selector: string, description?: string): Promise<string> {
    const locator = await this.getLocator(selector, description);
    
    try {
      const text = await locator.textContent({
        timeout: this.config.getTimeout('action')
      });
      
      this.logger.debug(`Retrieved text from: ${selector}`);
      return text || '';
    } catch (error) {
      this.logger.error(`Get text failed for: ${selector}`, error);
      throw error;
    }
  }

  /**
   * Enhanced visibility check
   */
  async isVisible(selector: string, description?: string): Promise<boolean> {
    try {
      const locator = await this.getLocator(selector, description);
      return await locator.isVisible({
        timeout: this.config.getTimeout('action')
      });
    } catch (error) {
      this.logger.debug(`Visibility check failed for: ${selector}`);
      return false;
    }
  }

  /**
   * Wait for element with enhanced error handling
   */
  async waitForElement(selector: string, description?: string, timeout?: number): Promise<Locator> {
    const locator = await this.getLocator(selector, description);
    
    try {
      await locator.waitFor({
        timeout: timeout || this.config.getTimeout('action')
      });
      
      return locator;
    } catch (error) {
      this.logger.error(`Wait for element failed: ${selector}`, error);
      throw error;
    }
  }

  /**
   * Enhanced assertion with better error messages
   */
  async assertElementVisible(selector: string, description?: string): Promise<void> {
    const locator = await this.getLocator(selector, description);
    
    try {
      await expect(locator).toBeVisible({
        timeout: this.config.getTimeout('expect')
      });
      
      this.logger.debug(`Assertion passed: ${selector} is visible`);
    } catch (error) {
      this.logger.error(`Assertion failed: ${selector} is not visible`, error);
      throw error;
    }
  }

  /**
   * Assert text content
   */
  async assertText(selector: string, expectedText: string, description?: string): Promise<void> {
    const locator = await this.getLocator(selector, description);
    
    try {
      await expect(locator).toHaveText(expectedText, {
        timeout: this.config.getTimeout('expect')
      });
      
      this.logger.debug(`Assertion passed: ${selector} has text: ${expectedText}`);
    } catch (error) {
      this.logger.error(`Assertion failed: ${selector} does not have expected text`, error);
      throw error;
    }
  }

  /**
   * Take screenshot with context
   */
  async takeScreenshot(name?: string): Promise<Buffer> {
    const screenshotName = name || `${this.constructor.name}_${Date.now()}`;
    
    try {
      const screenshot = await this.page.screenshot({
        fullPage: true,
        path: `screenshots/${screenshotName}.png`
      });
      
      this.logger.info(`Screenshot taken: ${screenshotName}`);
      return screenshot;
    } catch (error) {
      this.logger.error('Screenshot failed', error);
      throw error;
    }
  }

  /**
   * Get current page URL
   */
  getCurrentUrl(): string {
    return this.page.url();
  }

  /**
   * Get page title
   */
  async getTitle(): Promise<string> {
    return await this.page.title();
  }

  /**
   * Scroll to element
   */
  async scrollToElement(selector: string, description?: string): Promise<void> {
    const locator = await this.getLocator(selector, description);
    
    try {
      await locator.scrollIntoViewIfNeeded({
        timeout: this.config.getTimeout('action')
      });
      
      this.logger.debug(`Scrolled to: ${selector}`);
    } catch (error) {
      this.logger.error(`Scroll failed for: ${selector}`, error);
      throw error;
    }
  }

  /**
   * Wait for URL to change
   */
  async waitForUrlChange(expectedUrl?: string, timeout?: number): Promise<void> {
    const waitTimeout = timeout || this.config.getTimeout('navigation');
    
    if (expectedUrl) {
      await this.page.waitForURL(expectedUrl, { timeout: waitTimeout });
    } else {
      await this.page.waitForLoadState('networkidle', { timeout: waitTimeout });
    }
    
    this.logger.debug(`URL changed to: ${this.getCurrentUrl()}`);
  }

  /**
   * Execute JavaScript on the page
   */
  async executeScript<T>(script: string, ...args: any[]): Promise<T> {
    try {
      const result = await this.page.evaluate(script, ...args);
      this.logger.debug('JavaScript executed successfully');
      return result;
    } catch (error) {
      this.logger.error('JavaScript execution failed', error);
      throw error;
    }
  }

  /**
   * Handle alerts/dialogs
   */
  async handleDialog(accept: boolean = true, promptText?: string): Promise<void> {
    this.page.on('dialog', async dialog => {
      this.logger.info(`Dialog appeared: ${dialog.message()}`);
      
      if (dialog.type() === 'prompt' && promptText) {
        await dialog.accept(promptText);
      } else if (accept) {
        await dialog.accept();
      } else {
        await dialog.dismiss();
      }
    });
  }
}