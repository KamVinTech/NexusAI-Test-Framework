import { Page } from '@playwright/test';
import { Logger } from '../core/Logger';

export class AccessibilityTester {
  private logger = Logger.getInstance();

  constructor(private page: Page) {}

  async checkAccessibility(): Promise<any> {
    try {
      const violations = await this.page.evaluate(() => {
        // Basic a11y checks
        const issues: any[] = [];
        
        // Check for alt text on images
        document.querySelectorAll('img').forEach((img, index) => {
          if (!img.alt) {
            issues.push({ type: 'missing-alt', element: `img[${index}]` });
          }
        });

        // Check for form labels
        document.querySelectorAll('input, select, textarea').forEach((input, index) => {
          const id = input.id;
          if (id && !document.querySelector(`label[for="${id}"]`)) {
            issues.push({ type: 'missing-label', element: `${input.tagName}[${index}]` });
          }
        });

        return issues;
      });

      if (violations.length > 0) {
        this.logger.warn(`Accessibility violations found: ${violations.length}`);
      }

      return violations;
    } catch (error) {
      this.logger.error(`Accessibility check failed: ${error}`);
      return [];
    }
  }
}
