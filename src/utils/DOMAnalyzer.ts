/**
 * DOM Analyzer Utility
 * 
 * Purpose: Comprehensive DOM analysis and element discovery for locator optimization
 * Features:
 * - Page snapshot extraction with element hierarchy
 * - Element similarity analysis and matching
 * - Alternative selector generation (CSS, XPath, text, role)
 * - Element stability analysis over time
 * 
 * Usage: Used by LocatorHealer and InspectDOMTool for DOM-based locator strategies
 */

import { Page } from '@playwright/test';
import { Logger } from '../core/Logger';

export interface DOMElement {
  tagName: string;
  attributes: Record<string, string>;
  textContent?: string;
  children: DOMElement[];
  xpath: string;
  cssPath: string;
}

export interface DOMSnapshot {
  url: string;
  title: string;
  elements: DOMElement[];
  timestamp: number;
}

export class DOMAnalyzer {
  private logger: Logger;

  constructor() {
    this.logger = new Logger('DOMAnalyzer');
  }

  async getPageSnapshot(page: Page): Promise<DOMSnapshot> {
    try {
      const url = page.url();
      const title = await page.title();
      
      // Extract DOM structure with relevant information
      const elements = await page.evaluate(() => {
        const extractElement = (element: Element, index = 0): any => {
          const attributes: Record<string, string> = {};
          
          // Get all attributes
          for (let i = 0; i < element.attributes.length; i++) {
            const attr = element.attributes[i];
            attributes[attr.name] = attr.value;
          }

          // Generate XPath
          const getXPath = (el: Element): string => {
            if (el.id) {
              return `//*[@id="${el.id}"]`;
            }
            
            const parts: string[] = [];
            let current: Element | null = el;
            
            while (current && current.nodeType === Node.ELEMENT_NODE) {
              let selector = current.tagName.toLowerCase();
              
              if (current.className) {
                const classes = current.className.trim().split(/\s+/);
                if (classes.length > 0) {
                  selector += `[@class="${current.className}"]`;
                }
              }
              
              parts.unshift(selector);
              current = current.parentElement;
            }
            
            return '//' + parts.join('/');
          };

          // Generate CSS path
          const getCSSPath = (el: Element): string => {
            if (el.id) {
              return `#${el.id}`;
            }
            
            const parts: string[] = [];
            let current: Element | null = el;
            
            while (current && current.nodeType === Node.ELEMENT_NODE) {
              let selector = current.tagName.toLowerCase();
              
              if (current.className) {
                const classes = current.className.trim().split(/\s+/);
                if (classes.length > 0) {
                  selector += '.' + classes.join('.');
                }
              }
              
              parts.unshift(selector);
              current = current.parentElement;
            }
            
            return parts.join(' > ');
          };

          return {
            tagName: element.tagName.toLowerCase(),
            attributes,
            textContent: element.textContent?.trim().substring(0, 100) || undefined,
            xpath: getXPath(element),
            cssPath: getCSSPath(element),
            children: Array.from(element.children)
              .slice(0, 5) // Limit children to avoid huge snapshots
              .map((child, childIndex) => extractElement(child, childIndex))
          };
        };

        // Get interactive elements
        const interactiveSelectors = [
          'button', 'input', 'select', 'textarea', 'a[href]',
          '[onclick]', '[role="button"]', '[role="link"]',
          '[data-testid]', '[id]', '.btn', '.button'
        ];

        const elements: any[] = [];
        
        interactiveSelectors.forEach(selector => {
          const found = document.querySelectorAll(selector);
          found.forEach((element, index) => {
            if (index < 20) { // Limit to avoid huge snapshots
              elements.push(extractElement(element, index));
            }
          });
        });

        return elements;
      });

      return {
        url,
        title,
        elements,
        timestamp: Date.now()
      };
    } catch (error) {
      this.logger.error('Failed to get DOM snapshot', error);
      return {
        url: page.url(),
        title: 'Unknown',
        elements: [],
        timestamp: Date.now()
      };
    }
  }

  findSimilarElements(snapshot: DOMSnapshot, targetLocator: string): DOMElement[] {
    const similar: DOMElement[] = [];
    
    // Extract key characteristics from the target locator
    const characteristics = this.extractLocatorCharacteristics(targetLocator);
    
    snapshot.elements.forEach(element => {
      const similarity = this.calculateSimilarity(element, characteristics);
      if (similarity > 0.5) {
        similar.push(element);
      }
    });

    // Sort by similarity (highest first)
    return similar.sort((a, b) => {
      const simA = this.calculateSimilarity(a, characteristics);
      const simB = this.calculateSimilarity(b, characteristics);
      return simB - simA;
    });
  }

  private extractLocatorCharacteristics(locator: string): any {
    const characteristics: any = {
      ids: [],
      classes: [],
      attributes: [],
      tagName: null,
      text: null
    };

    // Extract ID
    const idMatch = locator.match(/#([a-zA-Z0-9_-]+)/);
    if (idMatch) {
      characteristics.ids.push(idMatch[1]);
    }

    // Extract classes
    const classMatches = locator.match(/\.([a-zA-Z0-9_-]+)/g);
    if (classMatches) {
      characteristics.classes = classMatches.map(cls => cls.substring(1));
    }

    // Extract tag name
    const tagMatch = locator.match(/^([a-zA-Z0-9]+)/);
    if (tagMatch) {
      characteristics.tagName = tagMatch[1].toLowerCase();
    }

    // Extract attributes
    const attrMatches = locator.match(/\[([^=\]]+)(?:=["']([^"']+)["'])?\]/g);
    if (attrMatches) {
      attrMatches.forEach(attr => {
        const match = attr.match(/\[([^=\]]+)(?:=["']([^"']+)["'])?\]/);
        if (match) {
          characteristics.attributes.push({
            name: match[1],
            value: match[2] || null
          });
        }
      });
    }

    return characteristics;
  }

  private calculateSimilarity(element: DOMElement, characteristics: any): number {
    let score = 0;
    let maxScore = 0;

    // Tag name similarity
    if (characteristics.tagName) {
      maxScore += 0.3;
      if (element.tagName === characteristics.tagName) {
        score += 0.3;
      }
    }

    // ID similarity
    if (characteristics.ids.length > 0) {
      maxScore += 0.4;
      const elementId = element.attributes.id;
      if (elementId && characteristics.ids.some((id: string) => elementId.includes(id))) {
        score += 0.4;
      }
    }

    // Class similarity
    if (characteristics.classes.length > 0) {
      maxScore += 0.2;
      const elementClasses = element.attributes.class?.split(/\s+/) || [];
      const matchingClasses = characteristics.classes.filter((cls: string) =>
        elementClasses.some(elCls => elCls.includes(cls))
      );
      score += (matchingClasses.length / characteristics.classes.length) * 0.2;
    }

    // Attribute similarity
    if (characteristics.attributes.length > 0) {
      maxScore += 0.1;
      const matchingAttrs = characteristics.attributes.filter((attr: any) =>
        element.attributes[attr.name] && 
        (!attr.value || element.attributes[attr.name].includes(attr.value))
      );
      score += (matchingAttrs.length / characteristics.attributes.length) * 0.1;
    }

    return maxScore > 0 ? score / maxScore : 0;
  }

  async analyzeElementStability(page: Page, locator: string, samples = 5): Promise<{
    isStable: boolean;
    confidence: number;
    variations: string[];
  }> {
    const variations: string[] = [];
    let stableCount = 0;

    for (let i = 0; i < samples; i++) {
      try {
        await page.waitForTimeout(1000); // Wait between samples
        
        const element = page.locator(locator);
        const isVisible = await element.isVisible({ timeout: 2000 });
        
        if (isVisible) {
          stableCount++;
          
          // Get current attributes for variation analysis
          const attributes = await element.evaluate(el => {
            const attrs: Record<string, string> = {};
            for (let j = 0; j < el.attributes.length; j++) {
              const attr = el.attributes[j];
              attrs[attr.name] = attr.value;
            }
            return attrs;
          });
          
          variations.push(JSON.stringify(attributes));
        }
      } catch (error) {
        // Element not found or not stable
      }
    }

    const confidence = stableCount / samples;
    const isStable = confidence >= 0.8;

    return {
      isStable,
      confidence,
      variations: [...new Set(variations)] // Remove duplicates
    };
  }

  generateAlternativeSelectors(element: DOMElement): string[] {
    const selectors: string[] = [];

    // CSS selectors
    if (element.attributes.id) {
      selectors.push(`#${element.attributes.id}`);
    }

    if (element.attributes.class) {
      const classes = element.attributes.class.split(/\s+/);
      selectors.push(`.${classes.join('.')}`);
      
      // Individual classes
      classes.forEach(cls => {
        selectors.push(`.${cls}`);
      });
    }

    // Attribute selectors
    Object.entries(element.attributes).forEach(([name, value]) => {
      if (name !== 'class' && name !== 'id') {
        selectors.push(`[${name}="${value}"]`);
        selectors.push(`[${name}*="${value}"]`);
      }
    });

    // Tag-based selectors
    selectors.push(element.tagName);

    // XPath
    selectors.push(element.xpath);

    // Text-based (if available)
    if (element.textContent) {
      selectors.push(`text=${element.textContent}`);
    }

    return selectors;
  }
}