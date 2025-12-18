/**
 * Configuration Manager
 * 
 * Purpose: Centralized configuration management with environment variable validation
 * Features:
 * - Zod schema validation for type safety
 * - Environment-specific configuration loading
 * - Singleton pattern for global access
 * - AI, MCP, logging, and test configuration management
 * 
 * Usage: ConfigManager.getInstance().getAIConfig()
 */

import * as dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const ConfigSchema = z.object({
  NODE_ENV: z.enum(['development', 'staging', 'production']).default('development'),
  BASE_URL: z.string().url().default('https://example.com'),
  HEADLESS: z.string().transform(val => val === 'true').default('true'),
  BROWSER: z.enum(['chromium', 'firefox', 'webkit']).default('chromium'),
  VIEWPORT_WIDTH: z.string().transform(Number).default('1280'),
  VIEWPORT_HEIGHT: z.string().transform(Number).default('720'),
  
  TEST_TIMEOUT: z.string().transform(Number).default('30000'),
  ACTION_TIMEOUT: z.string().transform(Number).default('10000'),
  NAVIGATION_TIMEOUT: z.string().transform(Number).default('30000'),
  EXPECT_TIMEOUT: z.string().transform(Number).default('5000'),
  RETRY_COUNT: z.string().transform(Number).default('2'),
  WORKERS: z.string().transform(Number).default('4'),
  
  OPENAI_API_KEY: z.string().optional(),
  CLAUDE_API_KEY: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  OLLAMA_BASE_URL: z.string().url().default('http://localhost:11434'),
  
  ENABLE_SELF_HEALING: z.string().transform(val => val === 'true').default('true'),
  ENABLE_AI_ANALYSIS: z.string().transform(val => val === 'true').default('true'),
  ENABLE_AUTO_FIX: z.string().transform(val => val === 'true').default('true'),
  AI_CONFIDENCE_THRESHOLD: z.string().transform(Number).default('0.8'),
  
  MCP_SERVER_PORT: z.string().transform(Number).default('3001'),
  MCP_ENABLE_TOOLS: z.string().transform(val => val === 'true').default('true'),
  
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  LOG_TO_FILE: z.string().transform(val => val === 'true').default('true'),
  LOG_DIR: z.string().default('logs'),
  
  ENABLE_AI_REPORTING: z.string().transform(val => val === 'true').default('true'),
  REPORT_DIR: z.string().default('reports'),
  SCREENSHOT_ON_FAILURE: z.string().transform(val => val === 'true').default('true'),
  VIDEO_ON_FAILURE: z.string().transform(val => val === 'true').default('true'),
  TRACE_ON_FAILURE: z.string().transform(val => val === 'true').default('true'),
  
  LOCATOR_MAX_RETRIES: z.string().transform(Number).default('3'),
  LOCATOR_RETRY_DELAY: z.string().transform(Number).default('1000')
});

type Config = z.infer<typeof ConfigSchema>;

export class ConfigManager {
  private static instance: ConfigManager;
  private config: Config;

  private constructor() {
    this.config = ConfigSchema.parse(process.env);
  }

  public static getInstance(): ConfigManager {
    if (!ConfigManager.instance) {
      ConfigManager.instance = new ConfigManager();
    }
    return ConfigManager.instance;
  }

  public getConfig(): Config {
    return this.config;
  }

  public getBaseURL(): string {
    return this.config.BASE_URL;
  }

  public isHeadless(): boolean {
    return this.config.HEADLESS;
  }

  public getBrowser(): string {
    return this.config.BROWSER;
  }

  public getViewport(): { width: number; height: number } {
    return {
      width: this.config.VIEWPORT_WIDTH,
      height: this.config.VIEWPORT_HEIGHT
    };
  }

  public getTimeout(type: 'test' | 'action' | 'navigation' | 'expect'): number {
    switch (type) {
      case 'test':
        return this.config.TEST_TIMEOUT;
      case 'action':
        return this.config.ACTION_TIMEOUT;
      case 'navigation':
        return this.config.NAVIGATION_TIMEOUT;
      case 'expect':
        return this.config.EXPECT_TIMEOUT;
      default:
        return this.config.TEST_TIMEOUT;
    }
  }

  public getRetryConfig(): number {
    return process.env.CI ? this.config.RETRY_COUNT : 0;
  }

  public getWorkerConfig(): number | undefined {
    return process.env.CI ? 1 : this.config.WORKERS;
  }

  public getWebServerConfig(): undefined {
    return undefined; // Override in specific environments if needed
  }

  public getAIConfig() {
    return {
      openaiApiKey: this.config.OPENAI_API_KEY,
      claudeApiKey: this.config.CLAUDE_API_KEY,
      geminiApiKey: this.config.GEMINI_API_KEY,
      ollamaBaseUrl: this.config.OLLAMA_BASE_URL,
      enableSelfHealing: this.config.ENABLE_SELF_HEALING,
      enableAIAnalysis: this.config.ENABLE_AI_ANALYSIS,
      enableAutoFix: this.config.ENABLE_AUTO_FIX,
      confidenceThreshold: this.config.AI_CONFIDENCE_THRESHOLD
    };
  }

  public getMCPConfig() {
    return {
      serverPort: this.config.MCP_SERVER_PORT,
      enableTools: this.config.MCP_ENABLE_TOOLS
    };
  }

  public getLogConfig() {
    return {
      level: this.config.LOG_LEVEL,
      toFile: this.config.LOG_TO_FILE,
      dir: this.config.LOG_DIR
    };
  }

  public getReportConfig() {
    return {
      enableAIReporting: this.config.ENABLE_AI_REPORTING,
      reportDir: this.config.REPORT_DIR,
      screenshotOnFailure: this.config.SCREENSHOT_ON_FAILURE,
      videoOnFailure: this.config.VIDEO_ON_FAILURE,
      traceOnFailure: this.config.TRACE_ON_FAILURE
    };
  }

  public getLocatorRetryConfig() {
    return {
      maxRetries: this.config.LOCATOR_MAX_RETRIES,
      retryDelay: this.config.LOCATOR_RETRY_DELAY
    };
  }
}