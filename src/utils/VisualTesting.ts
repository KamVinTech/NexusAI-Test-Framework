import { Page, expect } from '@playwright/test';

export class VisualTesting {
  constructor(private page: Page) {}

  async compareScreenshot(name: string, options?: { fullPage?: boolean; maxDiffPixels?: number }) {
    await expect(this.page).toHaveScreenshot(`${name}.png`, {
      fullPage: options?.fullPage ?? false,
      maxDiffPixels: options?.maxDiffPixels ?? 100
    });
  }

  async compareElement(selector: string, name: string) {
    const element = this.page.locator(selector);
    await expect(element).toHaveScreenshot(`${name}-element.png`);
  }

  async maskElements(selectors: string[]) {
    return selectors.map(selector => this.page.locator(selector));
  }
}
