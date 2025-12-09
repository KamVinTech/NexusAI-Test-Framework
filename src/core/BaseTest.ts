/**
 * Base Test Fixtures
 * 
 * Purpose: Provides reusable test fixtures and utilities for all tests
 * Features:
 * - Logger fixture for consistent test logging
 * - Config fixture for accessing framework configuration
 * - Extended Playwright test with custom fixtures
 * 
 * Usage: Import { test, expect } from this file instead of @playwright/test
 */

import { test as base, Page } from '@playwright/test';
import { Logger } from './Logger';
import { ConfigManager } from './ConfigManager';

export interface TestFixtures {
  logger: Logger;
  config: ConfigManager;
}

export const test = base.extend<TestFixtures>({
  logger: async ({}, use, testInfo) => {
    const logger = new Logger(testInfo.title);
    await use(logger);
  },

  config: async ({}, use) => {
    const config = ConfigManager.getInstance();
    await use(config);
  }
});

export { expect } from '@playwright/test';