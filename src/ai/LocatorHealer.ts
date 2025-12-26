/**
 * AI-Powered Locator Healing System
 * 
 * Purpose: Automatically fixes broken locators using AI and heuristic strategies
 * Features:
 * - Playwright-recommended locator prioritization (testid > role > text > css > xpath)
 * - Multiple healing strategies: DOM analysis, heuristics, AI generation
 * - Automatic POM file updates with confidence scoring
 * - XPath as last resort following Playwright best practices
 * 
 * Usage: Called automatically by BasePage when locators fail, or manually via heal-locators script
 */

import { Page, Locator } from '@playwright/test';
import { AIClient } from './AIClient';
import { Logger } from '../core/Logger';
import { ConfigManager } from '../core/ConfigManager';
import { DOMAnalyzer } from '../utils/DOMAnalyzer';
import * as fs from 'fs';
import * as path from 'path';

export interface LocatorStrategy {
  type: 'css' | 'xpath' | 'text' | 'role' | 'testid' | 'ai-generated';
  selector: string;
  confidence: number;
  reasoning?: string;
}

export interface HealingResult {
  success: boolean;
  originalLocator: string;
  newLocator?: string;
  strategy?: LocatorStrategy;
  confidence: number;
  attempts: LocatorStrategy[];
}

export class LocatorHealer {
  private aiClient: AIClient;
  private logger: Logger;
  private config: ConfigManager;
  private domAnalyzer: DOMAnalyzer;
  private healingCache: Map<string, HealingResult> = new Map();
  private healedLocators: Set<string> = new Set();

  constructor() {
    this.aiClient = new AIClient();
    this.logger = new Logger('LocatorHealer');
    this.config = ConfigManager.getInstance();
    this.domAnalyzer = new DOMAnalyzer();
    this.loadHealingCache();
  }

  async healLocator(
    page: Page,
    originalLocator: string,
    elementDescription?: string
  ): Promise<HealingResult> {
    // Check if already healed
    if (this.healedLocators.has(originalLocator)) {
      this.logger.debug(`Locator already healed: ${originalLocator}`);
      const cached = this.healingCache.get(originalLocator);
      if (cached) return cached;
    }

    this.logger.info(`Attempting to heal locator: ${originalLocator}`);

    const strategies = await this.generateHealingStrategies(
      page,
      originalLocator,
      elementDescription
    );

    const attempts: LocatorStrategy[] = [];
    
    for (const strategy of strategies) {
      attempts.push(strategy);
      
      try {
        const locator = this.createLocator(page, strategy);
        
        // Wait longer and check multiple states
        await locator.waitFor({ 
          timeout: 8000,
          state: 'visible'
        });
        
        // Verify element is actually usable
        const count = await locator.count();
        if (count > 0) {
          const result: HealingResult = {
            success: true,
            originalLocator,
            newLocator: strategy.selector,
            strategy,
            confidence: strategy.confidence,
            attempts
          };

          this.logger.logLocatorHealing(originalLocator, strategy.selector, strategy.confidence);
          
          // Cache the healing result
          this.healingCache.set(originalLocator, result);
          this.healedLocators.add(originalLocator);
          
          // Update POM file if confidence is high enough
          if (strategy.confidence >= this.config.getAIConfig().confidenceThreshold) {
            const updated = await this.updatePOMFile(originalLocator, strategy.selector);
            if (updated) {
              this.saveHealingCache();
            }
          }

          return result;
        }
      } catch (error) {
        this.logger.debug(`Strategy failed: ${strategy.type} - ${strategy.selector}`);
        continue;
      }
    }

    return {
      success: false,
      originalLocator,
      confidence: 0,
      attempts
    };
  }

  private async generateHealingStrategies(
    page: Page,
    originalLocator: string,
    elementDescription?: string
  ): Promise<LocatorStrategy[]> {
    const strategies: LocatorStrategy[] = [];

    // 1. Playwright recommended strategies (highest priority)
    strategies.push(...await this.generatePlaywrightStrategies(page, elementDescription));

    // 2. DOM analysis strategies
    const domSnapshot = await this.domAnalyzer.getPageSnapshot(page);
    strategies.push(...await this.generateDOMBasedStrategies(domSnapshot, originalLocator));

    // 3. Heuristic-based strategies
    strategies.push(...await this.generateHeuristicStrategies(originalLocator));

    // 4. AI-generated strategies
    if (this.config.getAIConfig().enableSelfHealing) {
      strategies.push(...await this.generateAIStrategies(page, originalLocator, elementDescription));
    }

    // 5. XPath strategies (last resort)
    strategies.push(...await this.generateXPathStrategies(originalLocator));

    // Sort by priority (confidence + strategy type)
    return strategies.sort((a, b) => this.getStrategyPriority(b) - this.getStrategyPriority(a));
  }

  private async generatePlaywrightStrategies(page: Page, elementDescription?: string): Promise<LocatorStrategy[]> {
    const strategies: LocatorStrategy[] = [];

    if (!elementDescription) return strategies;

    // 1. Test ID (highest priority)
    strategies.push({
      type: 'testid',
      selector: elementDescription.toLowerCase().replace(/\s+/g, '-'),
      confidence: 0.95,
      reasoning: 'Test ID - most reliable'
    });

    // 2. Role-based locators
    const roleKeywords = {
      'button': ['button', 'submit', 'click'],
      'link': ['link', 'navigate'],
      'textbox': ['input', 'field', 'text'],
      'checkbox': ['checkbox', 'check'],
      'radio': ['radio', 'option']
    };

    for (const [role, keywords] of Object.entries(roleKeywords)) {
      if (keywords.some(keyword => elementDescription.toLowerCase().includes(keyword))) {
        strategies.push({
          type: 'role',
          selector: role,
          confidence: 0.9,
          reasoning: 'Role-based locator - semantic'
        });
      }
    }

    // 3. Text-based locators
    const textMatch = elementDescription.match(/"([^"]+)"/); // Extract quoted text
    if (textMatch) {
      strategies.push({
        type: 'text',
        selector: textMatch[1],
        confidence: 0.85,
        reasoning: 'Text content - visible to users'
      });
    }

    return strategies;
  }

  private async generateHeuristicStrategies(originalLocator: string): Promise<LocatorStrategy[]> {
    const strategies: LocatorStrategy[] = [];

    // CSS selector variations (medium priority)
    if (originalLocator.includes('#')) {
      const id = originalLocator.split('#')[1].split(/[\s\.\[\]]/)[0];
      strategies.push({
        type: 'css',
        selector: `[id*="${id}"]`,
        confidence: 0.7,
        reasoning: 'Partial ID match'
      });
    }

    if (originalLocator.includes('.')) {
      const classes = originalLocator.match(/\.[a-zA-Z0-9_-]+/g);
      if (classes) {
        classes.forEach(cls => {
          strategies.push({
            type: 'css',
            selector: `[class*="${cls.substring(1)}"]`,
            confidence: 0.6,
            reasoning: 'Partial class match'
          });
        });
      }
    }

    return strategies;
  }

  private async generateXPathStrategies(originalLocator: string): Promise<LocatorStrategy[]> {
    const strategies: LocatorStrategy[] = [];

    // XPath strategies (lowest priority)
    if (originalLocator.startsWith('//') || originalLocator.startsWith('/')) {
      strategies.push(...this.convertXPathToCSS(originalLocator));
    }

    // Generic XPath fallbacks
    strategies.push(
      {
        type: 'xpath',
        selector: '//*[@id]',
        confidence: 0.3,
        reasoning: 'XPath fallback - any element with ID'
      },
      {
        type: 'xpath',
        selector: '//*[@class]',
        confidence: 0.25,
        reasoning: 'XPath fallback - any element with class'
      }
    );

    return strategies;
  }

  private getStrategyPriority(strategy: LocatorStrategy): number {
    const typePriority = {
      'testid': 1000,
      'role': 900,
      'text': 800,
      'css': 600,
      'ai-generated': 500,
      'xpath': 100
    };
    
    return (typePriority[strategy.type] || 0) + (strategy.confidence * 100);
  }

  private async generateDOMBasedStrategies(
    domSnapshot: any,
    originalLocator: string
  ): Promise<LocatorStrategy[]> {
    const strategies: LocatorStrategy[] = [];

    // Analyze DOM for similar elements
    const similarElements = this.domAnalyzer.findSimilarElements(domSnapshot, originalLocator);
    
    similarElements.forEach(element => {
      if (element.textContent) {
        strategies.push({
          type: 'text',
          selector: element.textContent.trim(),
          confidence: 0.85,
          reasoning: 'Text content match - user visible'
        });
      }

      if (element.attributes?.['data-testid']) {
        strategies.push({
          type: 'testid',
          selector: element.attributes['data-testid'],
          confidence: 0.95,
          reasoning: 'Test ID match - most reliable'
        });
      }

      if (element.attributes?.role) {
        strategies.push({
          type: 'role',
          selector: element.attributes.role,
          confidence: 0.9,
          reasoning: 'Role-based match - semantic'
        });
      }
    });

    return strategies;
  }

  private async generateAIStrategies(
    page: Page,
    originalLocator: string,
    elementDescription?: string
  ): Promise<LocatorStrategy[]> {
    try {
      const domSnapshot = await this.domAnalyzer.getPageSnapshot(page);
      const pageTitle = await page.title();
      const url = page.url();

      const prompt = `
You are an expert in web automation and locator strategies. I need help healing a broken locator.

Context:
- Page Title: ${pageTitle}
- URL: ${url}
- Original Locator: ${originalLocator}
- Element Description: ${elementDescription || 'Not provided'}

DOM Snapshot (relevant elements):
${JSON.stringify(domSnapshot.elements.slice(0, 20), null, 2)}

The original locator "${originalLocator}" is no longer working. Please suggest 3-5 alternative locator strategies that could target the same element.

Prioritize in this order (Playwright best practices):
1. Test IDs (data-testid) - most reliable
2. Role-based locators - semantic and accessible
3. Text-based locators - user-visible content
4. CSS selectors (ID, class, attributes)
5. XPath expressions - ONLY as last resort

Respond with a JSON array of strategies:
[
  {
    "type": "css|xpath|text|role|testid",
    "selector": "the actual selector string",
    "confidence": 0.0-1.0,
    "reasoning": "why this strategy should work"
  }
]
`;

      const response = await this.aiClient.generateStructuredResponse(
        prompt,
        {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              type: { type: 'string' },
              selector: { type: 'string' },
              confidence: { type: 'number' },
              reasoning: { type: 'string' }
            }
          }
        }
      );

      return (response.content as any[]).map((strategy: any) => ({
        ...strategy,
        type: strategy.type as LocatorStrategy['type']
      }));

    } catch (error) {
      this.logger.error('Failed to generate AI strategies', error);
      return [];
    }
  }

  private convertXPathToCSS(xpath: string): LocatorStrategy[] {
    const strategies: LocatorStrategy[] = [];

    // Simple XPath to CSS conversions
    const conversions = [
      {
        pattern: /\/\/(\w+)\[@id='([^']+)'\]/,
        replacement: (match: RegExpMatchArray) => `${match[1]}#${match[2]}`,
        confidence: 0.9
      },
      {
        pattern: /\/\/(\w+)\[@class='([^']+)'\]/,
        replacement: (match: RegExpMatchArray) => `${match[1]}.${match[2].replace(/\s+/g, '.')}`,
        confidence: 0.8
      },
      {
        pattern: /\/\/(\w+)\[contains\(@class,'([^']+)'\)\]/,
        replacement: (match: RegExpMatchArray) => `${match[1]}[class*="${match[2]}"]`,
        confidence: 0.7
      }
    ];

    conversions.forEach(conversion => {
      const match = xpath.match(conversion.pattern);
      if (match) {
        strategies.push({
          type: 'css',
          selector: conversion.replacement(match),
          confidence: conversion.confidence,
          reasoning: 'XPath to CSS conversion'
        });
      }
    });

    return strategies;
  }

  private createLocator(page: Page, strategy: LocatorStrategy): Locator {
    switch (strategy.type) {
      case 'css':
        return page.locator(strategy.selector);
      case 'xpath':
        return page.locator(`xpath=${strategy.selector}`);
      case 'text':
        return page.getByText(strategy.selector);
      case 'role':
        return page.getByRole(strategy.selector as any);
      case 'testid':
        return page.getByTestId(strategy.selector);
      default:
        return page.locator(strategy.selector);
    }
  }

  private async updatePOMFile(originalLocator: string, newLocator: string): Promise<boolean> {
    try {
      // Find POM files that might contain the locator
      const pomFiles = await this.findPOMFiles();
      let updated = false;
      
      for (const pomFile of pomFiles) {
        const content = fs.readFileSync(pomFile, 'utf-8');
        
        if (content.includes(originalLocator)) {
          // Create backup first
          const backupPath = `${pomFile}.backup.${Date.now()}`;
          fs.writeFileSync(backupPath, content);
          
          const updatedContent = content.replace(
            new RegExp(originalLocator.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'),
            newLocator
          );
          
          fs.writeFileSync(pomFile, updatedContent);
          this.logger.info(`Updated POM file: ${pomFile} (${originalLocator} -> ${newLocator})`);
          updated = true;
        }
      }
      
      return updated;
    } catch (error) {
      this.logger.error('Failed to update POM file', error);
      return false;
    }
  }

  private async findPOMFiles(): Promise<string[]> {
    const pomFiles: string[] = [];
    const searchDirs = ['src/pages', 'tests/pages', 'pages'];

    for (const dir of searchDirs) {
      if (fs.existsSync(dir)) {
        const files = this.getAllFiles(dir, ['.ts', '.js']);
        pomFiles.push(...files);
      }
    }

    return pomFiles;
  }

  private getAllFiles(dirPath: string, extensions: string[]): string[] {
    const files: string[] = [];
    
    const items = fs.readdirSync(dirPath);
    
    for (const item of items) {
      const fullPath = path.join(dirPath, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        files.push(...this.getAllFiles(fullPath, extensions));
      } else if (extensions.some(ext => item.endsWith(ext))) {
        files.push(fullPath);
      }
    }
    
    return files;
  }

  private loadHealingCache(): void {
    try {
      const cacheFile = path.join(process.cwd(), '.healing-cache.json');
      if (fs.existsSync(cacheFile)) {
        const data = JSON.parse(fs.readFileSync(cacheFile, 'utf-8'));
        this.healingCache = new Map(data.cache || []);
        this.healedLocators = new Set(data.healed || []);
        this.logger.debug(`Loaded ${this.healedLocators.size} healed locators from cache`);
      }
    } catch (error) {
      this.logger.debug('No healing cache found, starting fresh');
    }
  }

  private saveHealingCache(): void {
    try {
      const cacheFile = path.join(process.cwd(), '.healing-cache.json');
      const data = {
        cache: Array.from(this.healingCache.entries()),
        healed: Array.from(this.healedLocators),
        lastUpdated: new Date().toISOString()
      };
      fs.writeFileSync(cacheFile, JSON.stringify(data, null, 2));
      this.logger.debug('Healing cache saved');
    } catch (error) {
      this.logger.error('Failed to save healing cache', error);
    }
  }

  clearCache(): void {
    this.healingCache.clear();
    this.healedLocators.clear();
    const cacheFile = path.join(process.cwd(), '.healing-cache.json');
    if (fs.existsSync(cacheFile)) {
      fs.unlinkSync(cacheFile);
    }
    this.logger.info('Healing cache cleared');
  }
}