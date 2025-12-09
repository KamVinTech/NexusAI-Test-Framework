#!/usr/bin/env ts-node

/**
 * Locator Healing CLI Script
 * 
 * Purpose: Command-line interface for batch locator healing operations
 * Features:
 * - Batch healing from configuration files
 * - Single locator healing with URL and selector parameters
 * - Results reporting and success rate tracking
 * - Automatic task file generation with examples
 * 
 * Usage: npm run ai:heal or npm run ai:heal -- --url="..." --locator="..."
 */

import { chromium } from '@playwright/test';
import { LocatorHealer } from '../LocatorHealer';
import { Logger } from '../../core/Logger';
import { ConfigManager } from '../../core/ConfigManager';
import * as fs from 'fs';
import * as path from 'path';

const logger = new Logger('HealLocatorsScript');

interface HealingTask {
  url: string;
  locator: string;
  description?: string;
  filePath?: string;
}

class LocatorHealingScript {
  private locatorHealer: LocatorHealer;
  private config: ConfigManager;

  constructor() {
    this.locatorHealer = new LocatorHealer();
    this.config = ConfigManager.getInstance();
  }

  async run(): Promise<void> {
    logger.info('Starting locator healing script');

    try {
      const tasks = await this.loadHealingTasks();
      
      if (tasks.length === 0) {
        logger.info('No healing tasks found');
        return;
      }

      const browser = await chromium.launch({ headless: true });
      const results: any[] = [];

      for (const task of tasks) {
        logger.info(`Processing task: ${task.locator} on ${task.url}`);
        
        const page = await browser.newPage();
        
        try {
          await page.goto(task.url, { waitUntil: 'networkidle' });
          
          const result = await this.locatorHealer.healLocator(
            page,
            task.locator,
            task.description
          );

          results.push({
            ...task,
            result,
            timestamp: new Date().toISOString()
          });

          if (result.success) {
            logger.info(`✅ Healed: ${task.locator} -> ${result.newLocator}`);
          } else {
            logger.warn(`❌ Failed to heal: ${task.locator}`);
          }
        } catch (error) {
          logger.error(`Error processing task: ${task.locator}`, error);
          results.push({
            ...task,
            result: { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
            timestamp: new Date().toISOString()
          });
        } finally {
          await page.close();
        }
      }

      await browser.close();
      await this.saveResults(results);
      
      logger.info(`Healing script completed. Processed ${tasks.length} tasks.`);
      
    } catch (error) {
      logger.error('Healing script failed', error);
      process.exit(1);
    }
  }

  private async loadHealingTasks(): Promise<HealingTask[]> {
    const tasksFile = 'config/healing-tasks.json';
    
    if (!fs.existsSync(tasksFile)) {
      logger.warn(`Tasks file not found: ${tasksFile}. Creating example file.`);
      await this.createExampleTasksFile(tasksFile);
      return [];
    }

    try {
      const content = fs.readFileSync(tasksFile, 'utf-8');
      const tasks = JSON.parse(content);
      
      logger.info(`Loaded ${tasks.length} healing tasks`);
      return tasks;
    } catch (error) {
      logger.error('Failed to load healing tasks', error);
      return [];
    }
  }

  private async createExampleTasksFile(filePath: string): Promise<void> {
    const exampleTasks: HealingTask[] = [
      {
        url: 'https://example.com/login',
        locator: '#login-button',
        description: 'Login submit button',
        filePath: 'src/pages/LoginPage.ts'
      },
      {
        url: 'https://example.com/dashboard',
        locator: '.user-profile',
        description: 'User profile dropdown',
        filePath: 'src/pages/DashboardPage.ts'
      }
    ];

    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(filePath, JSON.stringify(exampleTasks, null, 2));
    logger.info(`Created example tasks file: ${filePath}`);
  }

  private async saveResults(results: any[]): Promise<void> {
    const resultsDir = 'ai-reports';
    if (!fs.existsSync(resultsDir)) {
      fs.mkdirSync(resultsDir, { recursive: true });
    }

    const resultsFile = path.join(resultsDir, `healing-results-${Date.now()}.json`);
    fs.writeFileSync(resultsFile, JSON.stringify(results, null, 2));

    const summary = {
      totalTasks: results.length,
      successful: results.filter(r => r.result.success).length,
      failed: results.filter(r => !r.result.success).length,
      successRate: (results.filter(r => r.result.success).length / results.length) * 100,
      timestamp: new Date().toISOString()
    };

    const summaryFile = path.join(resultsDir, 'healing-summary.json');
    fs.writeFileSync(summaryFile, JSON.stringify(summary, null, 2));

    logger.info(`Results saved to: ${resultsFile}`);
    logger.info(`Summary: ${summary.successful}/${summary.totalTasks} successful (${summary.successRate.toFixed(1)}%)`);
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
Usage: npm run ai:heal [options]

Options:
  --help, -h     Show this help message
  --url <url>    Heal specific URL
  --locator <selector>  Heal specific locator

Examples:
  npm run ai:heal
  npm run ai:heal -- --url="https://example.com" --locator="#login-button"
    `);
    return;
  }

  const urlIndex = args.indexOf('--url');
  const locatorIndex = args.indexOf('--locator');
  
  if (urlIndex !== -1 && locatorIndex !== -1) {
    const url = args[urlIndex + 1];
    const locator = args[locatorIndex + 1];
    
    if (!url || !locator) {
      console.error('Both --url and --locator are required for single healing');
      process.exit(1);
    }

    logger.info(`Healing single locator: ${locator} on ${url}`);
    
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    
    try {
      await page.goto(url, { waitUntil: 'networkidle' });
      
      const healer = new LocatorHealer();
      const result = await healer.healLocator(page, locator);
      
      console.log(JSON.stringify(result, null, 2));
      
      if (result.success) {
        logger.info(`✅ Success: ${locator} -> ${result.newLocator}`);
      } else {
        logger.warn(`❌ Failed to heal: ${locator}`);
      }
    } finally {
      await page.close();
      await browser.close();
    }
    
    return;
  }

  const script = new LocatorHealingScript();
  await script.run();
}

if (require.main === module) {
  main().catch(error => {
    logger.error('Script execution failed', error);
    process.exit(1);
  });
}