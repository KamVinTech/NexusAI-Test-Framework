import { MCPTool } from '../MCPServer';
import { Logger } from '../../core/Logger';
import { LocatorHealer } from '../../ai/LocatorHealer';
import { chromium, Browser, Page } from '@playwright/test';

export class HealLocatorTool implements MCPTool {
  name = 'heal_locator';
  description = 'Heal broken locators using AI-powered strategies';
  parameters = {
    type: 'object',
    properties: {
      url: {
        type: 'string',
        description: 'URL of the page to analyze'
      },
      locator: {
        type: 'string',
        description: 'The broken locator to heal'
      },
      elementDescription: {
        type: 'string',
        description: 'Description of the element (optional)'
      },
      browser: {
        type: 'string',
        enum: ['chromium', 'firefox', 'webkit'],
        default: 'chromium',
        description: 'Browser to use for analysis'
      }
    },
    required: ['url', 'locator']
  };

  private logger: Logger;
  private locatorHealer: LocatorHealer;

  constructor() {
    this.logger = new Logger('HealLocatorTool');
    this.locatorHealer = new LocatorHealer();
  }

  async execute(params: {
    url: string;
    locator: string;
    elementDescription?: string;
    browser?: string;
  }): Promise<any> {
    this.logger.info(`Healing locator: ${params.locator} on ${params.url}`);

    let browser: Browser | null = null;
    let page: Page | null = null;

    try {
      // Launch browser
      browser = await chromium.launch({ headless: true });
      page = await browser.newPage();
      
      // Navigate to the page
      await page.goto(params.url, { waitUntil: 'networkidle' });
      
      // Attempt to heal the locator
      const healingResult = await this.locatorHealer.healLocator(
        page,
        params.locator,
        params.elementDescription
      );

      this.logger.info(`Locator healing ${healingResult.success ? 'succeeded' : 'failed'}`);

      return {
        success: healingResult.success,
        originalLocator: healingResult.originalLocator,
        newLocator: healingResult.newLocator,
        strategy: healingResult.strategy,
        confidence: healingResult.confidence,
        attempts: healingResult.attempts,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.logger.error('Locator healing failed', error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        originalLocator: params.locator,
        timestamp: new Date().toISOString()
      };
    } finally {
      // Cleanup
      if (page) {
        await page.close();
      }
      if (browser) {
        await browser.close();
      }
    }
  }
}