import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Helper functions for configuration
function getBaseURL(): string {
  return process.env.BASE_URL || 'https://example.com';
}

function isHeadless(): boolean {
  return process.env.HEADLESS !== 'false';
}

function getViewport(): { width: number; height: number } {
  return {
    width: parseInt(process.env.VIEWPORT_WIDTH || '1280'),
    height: parseInt(process.env.VIEWPORT_HEIGHT || '720')
  };
}

function getTimeout(type: string): number {
  switch (type) {
    case 'test':
      return parseInt(process.env.TEST_TIMEOUT || '60000');
    case 'action':
      return parseInt(process.env.ACTION_TIMEOUT || '30000');
    case 'navigation':
      return parseInt(process.env.NAVIGATION_TIMEOUT || '60000');
    case 'expect':
      return parseInt(process.env.EXPECT_TIMEOUT || '15000');
    default:
      return 60000;
  }
}

function getRetryConfig(): number {
  return process.env.CI ? parseInt(process.env.RETRY_COUNT || '2') : 0;
}

function getWorkerConfig(): number | undefined {
  return process.env.CI ? 1 : parseInt(process.env.WORKERS || '4');
}

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: getRetryConfig(),
  workers: getWorkerConfig(),
  timeout: getTimeout('test'),
  expect: {
    timeout: getTimeout('expect')
  },
  globalSetup: require.resolve('./src/core/GlobalSetup.ts'),
  globalTeardown: require.resolve('./src/core/GlobalTeardown.ts'),
  
  reporter: [
    ['html', { outputFolder: 'playwright-report' }],
    ['json', { outputFile: 'test-results/results.json' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
    [require.resolve('./src/core/AIReporter.ts'), { outputDir: 'ai-reports' }]
  ],
  
  use: {
    baseURL: getBaseURL(),
    headless: isHeadless(),
    viewport: getViewport(),
    ignoreHTTPSErrors: true,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
    actionTimeout: getTimeout('action'),
    navigationTimeout: getTimeout('navigation'),
    launchOptions: {
      args: process.env.CI ? [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--disable-extensions'
      ] : process.env.VNC_ENABLED ? [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--display=:99'
      ] : []
    }
  },

  projects: [
    {
      name: 'chromium',
      use: { 
        ...devices['Desktop Chrome']
      }
    }
    // Uncomment for multi-browser testing
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] }
    // },
    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] }
    // },
    // {
    //   name: 'mobile-chrome',
    //   use: { ...devices['Pixel 5'] }
    // },
    // {
    //   name: 'mobile-safari',
    //   use: { ...devices['iPhone 12'] }
    // }
  ]
});