import { Page } from '@playwright/test';
import { Logger } from '../core/Logger';
import * as fs from 'fs';
import * as path from 'path';

export interface RecordedAction {
  type: 'click' | 'fill' | 'navigate' | 'select' | 'check' | 'press';
  selector: string;
  value?: string;
  timestamp: number;
  url: string;
  suggestedLocators: string[];
}

export class CodegenRecorder {
  private logger: Logger;
  private actions: RecordedAction[] = [];
  private isRecording = false;

  constructor() {
    this.logger = new Logger('CodegenRecorder');
  }

  async startRecording(page: Page): Promise<void> {
    this.isRecording = true;
    this.actions = [];
    this.logger.info('Started recording user interactions');

    await page.exposeFunction('recordAction', (action: RecordedAction) => {
      this.actions.push(action);
    });

    await page.addInitScript(() => {
      const getOptimalSelector = (element: Element): string[] => {
        const selectors: string[] = [];
        
        const testId = element.getAttribute('data-testid') || element.getAttribute('data-test');
        if (testId) selectors.push(`[data-testid="${testId}"]`);
        
        const role = element.getAttribute('role');
        const ariaLabel = element.getAttribute('aria-label');
        if (role && ariaLabel) selectors.push(`[role="${role}"][aria-label="${ariaLabel}"]`);
        
        if (element.id) selectors.push(`#${element.id}`);
        
        if (element instanceof HTMLInputElement && element.placeholder) {
          selectors.push(`input[placeholder="${element.placeholder}"]`);
        }
        
        const text = element.textContent?.trim();
        if (text && text.length < 50) selectors.push(`text="${text}"`);
        
        const classes = Array.from(element.classList).filter(c => !c.match(/^(active|hover|focus)/));
        if (classes.length) selectors.push(`.${classes.join('.')}`);
        
        return selectors;
      };

      document.addEventListener('click', (e) => {
        const target = e.target as Element;
        (window as any).recordAction({
          type: 'click',
          selector: getOptimalSelector(target)[0] || target.tagName,
          suggestedLocators: getOptimalSelector(target),
          timestamp: Date.now(),
          url: window.location.href
        });
      }, true);

      document.addEventListener('input', (e) => {
        const target = e.target as HTMLInputElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
          (window as any).recordAction({
            type: 'fill',
            selector: getOptimalSelector(target)[0] || target.tagName,
            value: target.value,
            suggestedLocators: getOptimalSelector(target),
            timestamp: Date.now(),
            url: window.location.href
          });
        }
      }, true);
    });
  }

  stopRecording(): RecordedAction[] {
    this.isRecording = false;
    this.logger.info(`Stopped recording. Captured ${this.actions.length} actions`);
    return this.actions;
  }

  generateTest(testName: string): string {
    const code = `import { test, expect } from '@playwright/test';

test('${testName}', async ({ page }) => {
${this.actions.map(action => this.actionToCode(action)).join('\n')}
});
`;
    return code;
  }

  private actionToCode(action: RecordedAction): string {
    const indent = '  ';
    switch (action.type) {
      case 'navigate':
        return `${indent}await page.goto('${action.url}');`;
      case 'click':
        return `${indent}await page.click('${action.selector}'); // Alternatives: ${action.suggestedLocators.slice(1, 3).join(', ')}`;
      case 'fill':
        return `${indent}await page.fill('${action.selector}', '${action.value}');`;
      default:
        return `${indent}// ${action.type}: ${action.selector}`;
    }
  }

  saveRecording(filename: string): void {
    const outputDir = 'recordings';
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
    
    const filepath = path.join(outputDir, `${filename}.json`);
    fs.writeFileSync(filepath, JSON.stringify(this.actions, null, 2));
    this.logger.info(`Recording saved to ${filepath}`);
  }
}
