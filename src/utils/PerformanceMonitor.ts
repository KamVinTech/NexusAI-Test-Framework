import { Page } from '@playwright/test';
import { Logger } from '../core/Logger';

export interface PerformanceMetrics {
  loadTime: number;
  domContentLoaded: number;
  firstContentfulPaint: number;
  timeToInteractive: number;
}

export class PerformanceMonitor {
  private logger = Logger.getInstance();

  constructor(private page: Page) {}

  async getMetrics(): Promise<PerformanceMetrics> {
    const metrics = await this.page.evaluate(() => {
      const perfData = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      const paintData = performance.getEntriesByType('paint');
      
      return {
        loadTime: perfData.loadEventEnd - perfData.fetchStart,
        domContentLoaded: perfData.domContentLoadedEventEnd - perfData.fetchStart,
        firstContentfulPaint: paintData.find(p => p.name === 'first-contentful-paint')?.startTime || 0,
        timeToInteractive: perfData.domInteractive - perfData.fetchStart
      };
    });

    this.logger.info(`Performance Metrics: ${JSON.stringify(metrics)}`);
    return metrics;
  }

  async assertLoadTime(maxTime: number) {
    const metrics = await this.getMetrics();
    if (metrics.loadTime > maxTime) {
      throw new Error(`Load time ${metrics.loadTime}ms exceeds threshold ${maxTime}ms`);
    }
  }
}
