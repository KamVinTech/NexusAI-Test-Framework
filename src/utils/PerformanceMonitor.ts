import { Page } from '@playwright/test';
import { Logger } from '../core/Logger';

export interface PerformanceMetrics {
  loadTime: number;
  domContentLoaded: number;
  firstContentfulPaint: number;
  timeToInteractive: number;
  largestContentfulPaint?: number;
  cumulativeLayoutShift?: number;
  firstInputDelay?: number;
  totalBlockingTime?: number;
}

export class PerformanceMonitor {
  private logger = Logger.getInstance();

  constructor(private page: Page) {}

  async getMetrics(): Promise<PerformanceMetrics> {
    const metrics = await this.page.evaluate(() => {
      const perfData = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      const paintData = performance.getEntriesByType('paint');
      
      // Web Vitals
      const lcpEntry = performance.getEntriesByType('largest-contentful-paint')[0] as any;
      const clsEntries = performance.getEntriesByType('layout-shift') as any[];
      const cls = clsEntries.reduce((sum, entry) => sum + (entry.value || 0), 0);
      
      return {
        loadTime: perfData.loadEventEnd - perfData.fetchStart,
        domContentLoaded: perfData.domContentLoadedEventEnd - perfData.fetchStart,
        firstContentfulPaint: paintData.find(p => p.name === 'first-contentful-paint')?.startTime || 0,
        timeToInteractive: perfData.domInteractive - perfData.fetchStart,
        largestContentfulPaint: lcpEntry?.startTime || 0,
        cumulativeLayoutShift: cls,
        totalBlockingTime: perfData.domInteractive - perfData.domContentLoadedEventEnd
      };
    });

    this.logger.info(`Performance Metrics: ${JSON.stringify(metrics)}`);
    return metrics;
  }

  async getWebVitals() {
    return {
      lcp: (await this.getMetrics()).largestContentfulPaint,
      cls: (await this.getMetrics()).cumulativeLayoutShift,
      fcp: (await this.getMetrics()).firstContentfulPaint
    };
  }

  async getResourceMetrics() {
    return await this.page.evaluate(() => {
      const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
      return resources.map(r => ({
        name: r.name,
        duration: r.duration,
        size: r.transferSize,
        type: r.initiatorType
      }));
    });
  }

  async assertLoadTime(maxTime: number) {
    const metrics = await this.getMetrics();
    if (metrics.loadTime > maxTime) {
      throw new Error(`Load time ${metrics.loadTime}ms exceeds threshold ${maxTime}ms`);
    }
  }
}
