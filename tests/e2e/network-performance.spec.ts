import { test, expect } from '@playwright/test';
import { NetworkMonitor } from '../../src/utils/NetworkMonitor';
import { DevToolsMetricsCollector } from '../../src/utils/DevToolsMetrics';
import { PerformanceMonitor } from '../../src/utils/PerformanceMonitor';
import { NetworkInterceptor } from '../../src/utils/NetworkInterceptor';

test.describe('Network & Performance Monitoring', () => {
  
  test('Track network requests and responses', async ({ page }) => {
    const networkMonitor = new NetworkMonitor(page);
    await networkMonitor.startMonitoring();

    await page.goto('https://example.com');
    await page.waitForLoadState('networkidle');

    const summary = networkMonitor.getSummary();
    
    expect(summary.totalRequests).toBeGreaterThan(0);
    expect(summary.avgResponseTime).toBeLessThan(5000);
    console.log('Network Summary:', summary);
  });

  test('Collect DevTools metrics', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'CDP only works with Chromium');
    
    const devTools = new DevToolsMetricsCollector(page);
    await devTools.startCollecting();

    await page.goto('https://example.com');
    
    const metrics = await devTools.getMetrics();
    
    expect(metrics.nodes).toBeGreaterThan(0);
    expect(metrics.jsHeapUsedSize).toBeGreaterThan(0);
    console.log('DevTools Metrics:', metrics);

    await devTools.stopCollecting();
  });

  test('Monitor page performance and Web Vitals', async ({ page }) => {
    const perfMonitor = new PerformanceMonitor(page);

    await page.goto('https://example.com');
    await page.waitForLoadState('load');

    const metrics = await perfMonitor.getMetrics();
    const webVitals = await perfMonitor.getWebVitals();
    const resources = await perfMonitor.getResourceMetrics();

    expect(metrics.loadTime).toBeLessThan(10000);
    expect(metrics.firstContentfulPaint).toBeGreaterThan(0);
    console.log('Performance Metrics:', metrics);
    console.log('Web Vitals:', webVitals);
    console.log('Resources:', resources.length);
  });

  test('Intercept and mock API responses', async ({ page }) => {
    const interceptor = new NetworkInterceptor(page);
    
    await interceptor.mockAPI('/api/users', {
      users: [{ id: 1, name: 'Mocked User' }]
    });
    
    await interceptor.startIntercepting();
    await page.goto('https://example.com');
  });

  test('Block specific resource types', async ({ page }) => {
    const interceptor = new NetworkInterceptor(page);
    
    await interceptor.blockResources(['image', 'stylesheet', 'font']);
    await page.goto('https://example.com');
    
    // Page loads faster without images/css/fonts
  });

  test('Identify slow network requests', async ({ page }) => {
    const networkMonitor = new NetworkMonitor(page);
    await networkMonitor.startMonitoring();

    await page.goto('https://example.com');
    await page.waitForLoadState('networkidle');

    const slowRequests = networkMonitor.getSlowRequests(1000);
    
    console.log(`Found ${slowRequests.length} slow requests (>1s)`);
    slowRequests.forEach(req => {
      console.log(`Slow: ${req.url} - ${req.duration}ms`);
    });
  });

  test('Combined monitoring - Full metrics', async ({ page, browserName }) => {
    const networkMonitor = new NetworkMonitor(page);
    const perfMonitor = new PerformanceMonitor(page);
    
    await networkMonitor.startMonitoring();

    await page.goto('https://example.com');
    await page.waitForLoadState('networkidle');

    const networkSummary = networkMonitor.getSummary();
    const perfMetrics = await perfMonitor.getMetrics();
    const webVitals = await perfMonitor.getWebVitals();

    const report = {
      network: networkSummary,
      performance: perfMetrics,
      webVitals
    };

    console.log('Complete Report:', JSON.stringify(report, null, 2));

    // Assertions
    expect(networkSummary.failedRequests).toBe(0);
    expect(perfMetrics.loadTime).toBeLessThan(10000);
    expect(webVitals.fcp).toBeLessThan(3000);
  });
});
