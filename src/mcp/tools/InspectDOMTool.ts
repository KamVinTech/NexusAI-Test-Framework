/**
 * DOM Inspector MCP Tool
 * 
 * Purpose: MCP tool for comprehensive DOM analysis and locator optimization
 * Features:
 * - Full, interactive, form, and navigation analysis modes
 * - Element discovery and alternative selector generation
 * - Accessibility and performance analysis
 * - Custom selector testing and validation
 * 
 * Usage: Called via MCP server by external LLMs for DOM inspection tasks
 */

import { MCPTool } from '../MCPServer';
import { Logger } from '../../core/Logger';
import { DOMAnalyzer } from '../../utils/DOMAnalyzer';
import { chromium, Browser, Page } from '@playwright/test';

export class InspectDOMTool implements MCPTool {
  name = 'inspect_dom';
  description = 'Inspect and analyze DOM structure for locator optimization and element discovery';
  parameters = {
    type: 'object',
    properties: {
      url: {
        type: 'string',
        description: 'URL of the page to inspect'
      },
      selector: {
        type: 'string',
        description: 'CSS selector to focus analysis on specific elements (optional)'
      },
      analysisType: {
        type: 'string',
        enum: ['full', 'interactive', 'forms', 'navigation', 'custom'],
        default: 'interactive',
        description: 'Type of DOM analysis to perform'
      },
      includeChildren: {
        type: 'boolean',
        default: false,
        description: 'Include child elements in analysis'
      },
      generateAlternatives: {
        type: 'boolean',
        default: true,
        description: 'Generate alternative selectors for found elements'
      },
      browser: {
        type: 'string',
        enum: ['chromium', 'firefox', 'webkit'],
        default: 'chromium',
        description: 'Browser to use for inspection'
      }
    },
    required: ['url']
  };

  private logger: Logger;
  private domAnalyzer: DOMAnalyzer;

  constructor() {
    this.logger = new Logger('InspectDOMTool');
    this.domAnalyzer = new DOMAnalyzer();
  }

  async execute(params: {
    url: string;
    selector?: string;
    analysisType?: string;
    includeChildren?: boolean;
    generateAlternatives?: boolean;
    browser?: string;
  }): Promise<any> {
    this.logger.info(`Inspecting DOM for: ${params.url}`);

    let browser: Browser | null = null;
    let page: Page | null = null;

    try {
      // Launch browser
      browser = await chromium.launch({ headless: true });
      page = await browser.newPage();
      
      // Navigate to the page
      await page.goto(params.url, { waitUntil: 'networkidle' });
      
      // Get DOM snapshot
      const snapshot = await this.domAnalyzer.getPageSnapshot(page);
      
      // Perform specific analysis based on type
      let analysisResults: any = {};
      
      switch (params.analysisType) {
        case 'full':
          analysisResults = await this.performFullAnalysis(page, snapshot);
          break;
        case 'interactive':
          analysisResults = await this.performInteractiveAnalysis(page, snapshot);
          break;
        case 'forms':
          analysisResults = await this.performFormAnalysis(page, snapshot);
          break;
        case 'navigation':
          analysisResults = await this.performNavigationAnalysis(page, snapshot);
          break;
        case 'custom':
          if (params.selector) {
            analysisResults = await this.performCustomAnalysis(page, params.selector, params.includeChildren);
          }
          break;
        default:
          analysisResults = await this.performInteractiveAnalysis(page, snapshot);
      }

      // Generate alternative selectors if requested
      let alternatives: any[] = [];
      if (params.generateAlternatives) {
        alternatives = this.generateAlternativeSelectors(snapshot.elements);
      }

      this.logger.info('DOM inspection completed');

      return {
        success: true,
        url: params.url,
        snapshot: {
          title: snapshot.title,
          elementCount: snapshot.elements.length,
          timestamp: snapshot.timestamp
        },
        analysis: analysisResults,
        alternatives: alternatives,
        recommendations: this.generateRecommendations(analysisResults),
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.logger.error('DOM inspection failed', error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        url: params.url,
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

  private async performFullAnalysis(page: Page, snapshot: any): Promise<any> {
    return {
      totalElements: snapshot.elements.length,
      elementTypes: this.categorizeElements(snapshot.elements),
      pageStructure: await this.analyzePageStructure(page),
      accessibility: await this.analyzeAccessibility(page),
      performance: await this.analyzePerformance(page)
    };
  }

  private async performInteractiveAnalysis(page: Page, snapshot: any): Promise<any> {
    const interactiveElements = snapshot.elements.filter((el: any) => 
      ['button', 'input', 'select', 'textarea', 'a'].includes(el.tagName) ||
      el.attributes.onclick ||
      el.attributes.role === 'button' ||
      el.attributes.role === 'link'
    );

    return {
      interactiveElementCount: interactiveElements.length,
      buttons: interactiveElements.filter((el: any) => el.tagName === 'button' || el.attributes.role === 'button'),
      links: interactiveElements.filter((el: any) => el.tagName === 'a' || el.attributes.role === 'link'),
      inputs: interactiveElements.filter((el: any) => ['input', 'select', 'textarea'].includes(el.tagName)),
      clickableElements: interactiveElements.filter((el: any) => el.attributes.onclick),
      recommendations: this.getInteractiveElementRecommendations(interactiveElements)
    };
  }

  private async performFormAnalysis(page: Page, snapshot: any): Promise<any> {
    const forms = await page.evaluate(() => {
      const formElements = Array.from(document.querySelectorAll('form'));
      return formElements.map(form => ({
        id: form.id,
        action: form.action,
        method: form.method,
        fieldCount: form.querySelectorAll('input, select, textarea').length,
        submitButtons: form.querySelectorAll('button[type="submit"], input[type="submit"]').length
      }));
    });

    const formFields = snapshot.elements.filter((el: any) => 
      ['input', 'select', 'textarea'].includes(el.tagName)
    );

    return {
      formCount: forms.length,
      forms: forms,
      totalFields: formFields.length,
      fieldTypes: this.categorizeFormFields(formFields),
      validationElements: formFields.filter((el: any) => 
        el.attributes.required || el.attributes.pattern
      )
    };
  }

  private async performNavigationAnalysis(page: Page, snapshot: any): Promise<any> {
    const navigationElements = await page.evaluate(() => {
      const navElements = Array.from(document.querySelectorAll('nav, [role="navigation"]'));
      const menuElements = Array.from(document.querySelectorAll('[role="menu"], [role="menubar"]'));
      const breadcrumbs = Array.from(document.querySelectorAll('[role="breadcrumb"]'));
      
      return {
        navigation: navElements.length,
        menus: menuElements.length,
        breadcrumbs: breadcrumbs.length,
        links: document.querySelectorAll('a[href]').length
      };
    });

    return {
      ...navigationElements,
      navigationStructure: this.analyzeNavigationStructure(snapshot.elements)
    };
  }

  private async performCustomAnalysis(page: Page, selector: string, includeChildren?: boolean): Promise<any> {
    try {
      const elements = await page.evaluate((sel, children) => {
        const found = Array.from(document.querySelectorAll(sel));
        return found.map(el => ({
          tagName: el.tagName.toLowerCase(),
          id: el.id,
          className: el.className,
          textContent: el.textContent?.trim().substring(0, 100),
          attributes: Array.from(el.attributes).reduce((acc: any, attr) => {
            acc[attr.name] = attr.value;
            return acc;
          }, {}),
          childCount: children ? el.children.length : 0
        }));
      }, selector, includeChildren);

      return {
        selector,
        matchCount: elements.length,
        elements: elements,
        uniqueAttributes: this.extractUniqueAttributes(elements)
      };
    } catch (error) {
      return {
        selector,
        error: error instanceof Error ? error.message : 'Invalid selector',
        matchCount: 0
      };
    }
  }

  private categorizeElements(elements: any[]): any {
    const categories: any = {};
    
    elements.forEach(el => {
      const tag = el.tagName;
      categories[tag] = (categories[tag] || 0) + 1;
    });
    
    return categories;
  }

  private categorizeFormFields(fields: any[]): any {
    const types: any = {};
    
    fields.forEach(field => {
      const type = field.attributes.type || field.tagName;
      types[type] = (types[type] || 0) + 1;
    });
    
    return types;
  }

  private async analyzePageStructure(page: Page): Promise<any> {
    return await page.evaluate(() => {
      return {
        headings: {
          h1: document.querySelectorAll('h1').length,
          h2: document.querySelectorAll('h2').length,
          h3: document.querySelectorAll('h3').length,
          h4: document.querySelectorAll('h4').length,
          h5: document.querySelectorAll('h5').length,
          h6: document.querySelectorAll('h6').length
        },
        sections: document.querySelectorAll('section').length,
        articles: document.querySelectorAll('article').length,
        divs: document.querySelectorAll('div').length
      };
    });
  }

  private async analyzeAccessibility(page: Page): Promise<any> {
    return await page.evaluate(() => {
      return {
        altTexts: document.querySelectorAll('img[alt]').length,
        missingAltTexts: document.querySelectorAll('img:not([alt])').length,
        ariaLabels: document.querySelectorAll('[aria-label]').length,
        ariaDescriptions: document.querySelectorAll('[aria-describedby]').length,
        focusableElements: document.querySelectorAll('button, input, select, textarea, a[href]').length
      };
    });
  }

  private async analyzePerformance(page: Page): Promise<any> {
    const metrics = await page.evaluate(() => ({
      domElements: document.querySelectorAll('*').length,
      images: document.querySelectorAll('img').length,
      scripts: document.querySelectorAll('script').length,
      stylesheets: document.querySelectorAll('link[rel="stylesheet"]').length
    }));

    return metrics;
  }

  private analyzeNavigationStructure(elements: any[]): any {
    const navElements = elements.filter(el => 
      el.tagName === 'nav' || 
      el.attributes.role === 'navigation' ||
      el.attributes.role === 'menu'
    );

    return {
      navigationCount: navElements.length,
      hasMainNavigation: navElements.some(el => el.attributes.role === 'navigation'),
      hasMenus: navElements.some(el => el.attributes.role === 'menu')
    };
  }

  private extractUniqueAttributes(elements: any[]): string[] {
    const attributes = new Set<string>();
    
    elements.forEach(el => {
      Object.keys(el.attributes || {}).forEach(attr => {
        attributes.add(attr);
      });
    });
    
    return Array.from(attributes);
  }

  private generateAlternativeSelectors(elements: any[]): any[] {
    return elements.slice(0, 10).map(element => ({
      element: {
        tagName: element.tagName,
        id: element.attributes.id,
        class: element.attributes.class
      },
      selectors: this.domAnalyzer.generateAlternativeSelectors(element)
    }));
  }

  private getInteractiveElementRecommendations(elements: any[]): string[] {
    const recommendations: string[] = [];
    
    const elementsWithoutIds = elements.filter(el => !el.attributes.id);
    if (elementsWithoutIds.length > 0) {
      recommendations.push(`${elementsWithoutIds.length} interactive elements lack ID attributes`);
    }
    
    const elementsWithoutTestIds = elements.filter(el => !el.attributes['data-testid']);
    if (elementsWithoutTestIds.length > 0) {
      recommendations.push(`${elementsWithoutTestIds.length} interactive elements lack test IDs`);
    }
    
    const elementsWithoutAriaLabels = elements.filter(el => 
      !el.attributes['aria-label'] && !el.textContent
    );
    if (elementsWithoutAriaLabels.length > 0) {
      recommendations.push(`${elementsWithoutAriaLabels.length} interactive elements lack accessible labels`);
    }
    
    return recommendations;
  }

  private generateRecommendations(analysis: any): string[] {
    const recommendations: string[] = [];
    
    if (analysis.recommendations) {
      recommendations.push(...analysis.recommendations);
    }
    
    // Add general recommendations based on analysis
    if (analysis.interactiveElementCount > 20) {
      recommendations.push('Consider using page object pattern for better maintainability');
    }
    
    if (analysis.formCount > 0) {
      recommendations.push('Use data-testid attributes for form elements');
    }
    
    return recommendations;
  }
}