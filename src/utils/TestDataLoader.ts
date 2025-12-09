/**
 * Test Data Loader
 * 
 * Purpose: Centralized test data management with support for multiple formats
 * Features:
 * - JSON and YAML test data loading with validation
 * - Environment-specific data merging
 * - User, locator, and form data management
 * - Dynamic data generation and random selection
 * 
 * Usage: TestDataLoader.getInstance().getUser('validUser') or .getFormData('loginForm')
 */

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { Logger } from '../core/Logger';
import { ConfigManager } from '../core/ConfigManager';

export interface TestUser {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
}

export interface TestEnvironment {
  baseUrl: string;
  apiUrl: string;
}

export interface TestDataConfig {
  users: Record<string, TestUser>;
  testData: any;
  environments: Record<string, TestEnvironment>;
  locators: Record<string, Record<string, string>>;
}

export class TestDataLoader {
  private static instance: TestDataLoader;
  private logger: Logger;
  private config: ConfigManager;
  private testData: TestDataConfig | null = null;

  private constructor() {
    this.logger = new Logger('TestDataLoader');
    this.config = ConfigManager.getInstance();
  }

  public static getInstance(): TestDataLoader {
    if (!TestDataLoader.instance) {
      TestDataLoader.instance = new TestDataLoader();
    }
    return TestDataLoader.instance;
  }

  /**
   * Load test data from JSON or YAML file
   */
  public loadTestData(filePath?: string): TestDataConfig {
    if (this.testData) {
      return this.testData;
    }

    const dataPath = filePath || this.getDefaultDataPath();
    
    try {
      if (!fs.existsSync(dataPath)) {
        throw new Error(`Test data file not found: ${dataPath}`);
      }

      const fileContent = fs.readFileSync(dataPath, 'utf-8');
      const fileExtension = path.extname(dataPath).toLowerCase();

      if (fileExtension === '.json') {
        this.testData = JSON.parse(fileContent);
      } else if (fileExtension === '.yaml' || fileExtension === '.yml') {
        this.testData = yaml.load(fileContent) as TestDataConfig;
      } else {
        throw new Error(`Unsupported file format: ${fileExtension}`);
      }

      this.logger.info(`Test data loaded from: ${dataPath}`);
      return this.testData;
    } catch (error) {
      this.logger.error('Failed to load test data', error);
      throw error;
    }
  }

  /**
   * Get user data by key
   */
  public getUser(userKey: string): TestUser {
    const data = this.loadTestData();
    
    if (!data.users[userKey]) {
      throw new Error(`User not found: ${userKey}`);
    }

    return data.users[userKey];
  }

  /**
   * Get environment configuration
   */
  public getEnvironment(envKey?: string): TestEnvironment {
    const data = this.loadTestData();
    const environment = envKey || this.config.getConfig().NODE_ENV;
    
    if (!data.environments[environment]) {
      throw new Error(`Environment not found: ${environment}`);
    }

    return data.environments[environment];
  }

  /**
   * Get locator by category and key
   */
  public getLocator(category: string, key: string): string {
    const data = this.loadTestData();
    
    if (!data.locators[category] || !data.locators[category][key]) {
      throw new Error(`Locator not found: ${category}.${key}`);
    }

    return data.locators[category][key];
  }

  /**
   * Get test data by path (dot notation)
   */
  public getTestData(dataPath: string): any {
    const data = this.loadTestData();
    const pathParts = dataPath.split('.');
    
    let result = data.testData;
    for (const part of pathParts) {
      if (result && typeof result === 'object' && part in result) {
        result = result[part];
      } else {
        throw new Error(`Test data not found: ${dataPath}`);
      }
    }

    return result;
  }

  /**
   * Get form data by form name
   */
  public getFormData(formName: string): any {
    return this.getTestData(`formData.${formName}`);
  }

  /**
   * Get URL by key
   */
  public getUrl(urlKey: string): string {
    return this.getTestData(`urls.${urlKey}`);
  }

  /**
   * Get timeout value
   */
  public getTimeout(timeoutKey: string): number {
    return this.getTestData(`timeouts.${timeoutKey}`);
  }

  /**
   * Get error message
   */
  public getErrorMessage(messageKey: string): string {
    return this.getTestData(`errorMessages.${messageKey}`);
  }

  /**
   * Get search queries
   */
  public getSearchQueries(): string[] {
    return this.getTestData('searchQueries');
  }

  /**
   * Get random user
   */
  public getRandomUser(): TestUser {
    const data = this.loadTestData();
    const userKeys = Object.keys(data.users);
    const randomKey = userKeys[Math.floor(Math.random() * userKeys.length)];
    return data.users[randomKey];
  }

  /**
   * Get random search query
   */
  public getRandomSearchQuery(): string {
    const queries = this.getSearchQueries();
    return queries[Math.floor(Math.random() * queries.length)];
  }

  /**
   * Merge environment-specific data
   */
  public mergeEnvironmentData(baseData: any, environment?: string): any {
    const env = environment || this.config.getConfig().NODE_ENV;
    const envData = this.getEnvironment(env);
    
    return {
      ...baseData,
      ...envData
    };
  }

  /**
   * Validate test data structure
   */
  public validateTestData(): boolean {
    try {
      const data = this.loadTestData();
      
      // Check required sections
      const requiredSections = ['users', 'testData', 'environments', 'locators'];
      for (const section of requiredSections) {
        if (!data[section as keyof TestDataConfig]) {
          throw new Error(`Missing required section: ${section}`);
        }
      }

      // Validate users
      for (const [userKey, user] of Object.entries(data.users)) {
        if (!user.email || !user.password) {
          throw new Error(`Invalid user data for: ${userKey}`);
        }
      }

      // Validate environments
      for (const [envKey, env] of Object.entries(data.environments)) {
        if (!env.baseUrl) {
          throw new Error(`Invalid environment data for: ${envKey}`);
        }
      }

      this.logger.info('Test data validation passed');
      return true;
    } catch (error) {
      this.logger.error('Test data validation failed', error);
      return false;
    }
  }

  /**
   * Reload test data (useful for dynamic updates)
   */
  public reloadTestData(filePath?: string): TestDataConfig {
    this.testData = null;
    return this.loadTestData(filePath);
  }

  /**
   * Get default data file path
   */
  private getDefaultDataPath(): string {
    const possiblePaths = [
      'config/test-data.json',
      'config/test-data.yaml',
      'config/test-data.yml',
      'test-data.json',
      'test-data.yaml',
      'test-data.yml'
    ];

    for (const filePath of possiblePaths) {
      if (fs.existsSync(filePath)) {
        return filePath;
      }
    }

    throw new Error('No test data file found in default locations');
  }

  /**
   * Generate test data dynamically
   */
  public generateDynamicData(): any {
    const timestamp = Date.now();
    
    return {
      uniqueEmail: `test.${timestamp}@example.com`,
      uniqueUsername: `user_${timestamp}`,
      randomString: Math.random().toString(36).substring(7),
      currentDate: new Date().toISOString().split('T')[0],
      currentTimestamp: timestamp
    };
  }
}