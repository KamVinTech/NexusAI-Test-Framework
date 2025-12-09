# Network Interception & Performance Monitoring

## Overview

NexusAI provides comprehensive network interception, DevTools metrics, and performance monitoring capabilities.

## Components

### 1. NetworkMonitor
**Track all network requests and responses**

```typescript
import { NetworkMonitor } from '@/utils/NetworkMonitor';

const monitor = new NetworkMonitor(page);
await monitor.startMonitoring();

await page.goto('https://example.com');

const summary = monitor.getSummary();
console.log('Total Requests:', summary.totalRequests);
console.log('Failed Requests:', summary.failedRequests);
console.log('Avg Response Time:', summary.avgResponseTime);
console.log('Total Size:', summary.totalSize);

// Get slow requests
const slowRequests = monitor.getSlowRequests(1000); // >1s

// Get requests by type
const apiRequests = monitor.getRequestsByType('xhr');
```

### 2. DevToolsMetricsCollector
**Chrome DevTools Protocol metrics**

```typescript
import { DevToolsMetricsCollector } from '@/utils/DevToolsMetrics';

const devTools = new DevToolsMetricsCollector(page);
await devTools.startCollecting();

await page.goto('https://example.com');

const metrics = await devTools.getMetrics();
console.log('DOM Nodes:', metrics.nodes);
console.log('JS Heap Used:', metrics.jsHeapUsedSize);
console.log('Layout Count:', metrics.layoutCount);
console.log('Script Duration:', metrics.scriptDuration);

await devTools.stopCollecting();
```

### 3. PerformanceMonitor (Enhanced)
**Web Vitals and resource metrics**

```typescript
import { PerformanceMonitor } from '@/utils/PerformanceMonitor';

const perf = new PerformanceMonitor(page);

await page.goto('https://example.com');

// Standard metrics
const metrics = await perf.getMetrics();
console.log('Load Time:', metrics.loadTime);
console.log('FCP:', metrics.firstContentfulPaint);
console.log('LCP:', metrics.largestContentfulPaint);
console.log('CLS:', metrics.cumulativeLayoutShift);

// Web Vitals
const vitals = await perf.getWebVitals();
console.log('Web Vitals:', vitals);

// Resource metrics
const resources = await perf.getResourceMetrics();
console.log('Resources loaded:', resources.length);
```

### 4. NetworkInterceptor
**Mock and modify network traffic**

```typescript
import { NetworkInterceptor } from '@/utils/NetworkInterceptor';

const interceptor = new NetworkInterceptor(page);

// Mock API response
await interceptor.mockAPI('/api/users', {
  users: [{ id: 1, name: 'Test User' }]
});

// Block resources
await interceptor.blockResources(['image', 'stylesheet', 'font']);

// Add custom rule
interceptor.addRule({
  urlPattern: /api\/data/,
  method: 'GET',
  mockResponse: { data: 'mocked' }
});

await interceptor.startIntercepting();
```

## Use Cases

### 1. Performance Testing

```typescript
test('Page loads within 3 seconds', async ({ page }) => {
  const perf = new PerformanceMonitor(page);
  
  await page.goto('https://example.com');
  
  const metrics = await perf.getMetrics();
  expect(metrics.loadTime).toBeLessThan(3000);
  expect(metrics.firstContentfulPaint).toBeLessThan(1500);
});
```

### 2. Network Monitoring

```typescript
test('No failed requests', async ({ page }) => {
  const monitor = new NetworkMonitor(page);
  await monitor.startMonitoring();
  
  await page.goto('https://example.com');
  
  const summary = monitor.getSummary();
  expect(summary.failedRequests).toBe(0);
});
```

### 3. API Mocking

```typescript
test('Mock API for testing', async ({ page }) => {
  const interceptor = new NetworkInterceptor(page);
  
  await interceptor.mockAPI('/api/products', {
    products: [
      { id: 1, name: 'Product 1', price: 100 }
    ]
  });
  
  await interceptor.startIntercepting();
  await page.goto('https://example.com/products');
  
  // Page will use mocked data
});
```

### 4. Resource Optimization

```typescript
test('Block unnecessary resources', async ({ page }) => {
  const interceptor = new NetworkInterceptor(page);
  
  // Block images, fonts, and stylesheets for faster testing
  await interceptor.blockResources(['image', 'font', 'stylesheet']);
  
  await page.goto('https://example.com');
  // Loads much faster
});
```

### 5. DevTools Metrics

```typescript
test('Monitor memory usage', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium');
  
  const devTools = new DevToolsMetricsCollector(page);
  await devTools.startCollecting();
  
  await page.goto('https://example.com');
  
  const metrics = await devTools.getMetrics();
  
  // Check for memory leaks
  expect(metrics.jsHeapUsedSize).toBeLessThan(50 * 1024 * 1024); // 50MB
  
  await devTools.stopCollecting();
});
```

### 6. Web Vitals Monitoring

```typescript
test('Web Vitals within thresholds', async ({ page }) => {
  const perf = new PerformanceMonitor(page);
  
  await page.goto('https://example.com');
  
  const vitals = await perf.getWebVitals();
  
  // Google's recommended thresholds
  expect(vitals.lcp).toBeLessThan(2500); // LCP < 2.5s
  expect(vitals.fcp).toBeLessThan(1800); // FCP < 1.8s
  expect(vitals.cls).toBeLessThan(0.1);  // CLS < 0.1
});
```

### 7. Complete Monitoring

```typescript
test('Full performance report', async ({ page }) => {
  const network = new NetworkMonitor(page);
  const perf = new PerformanceMonitor(page);
  
  await network.startMonitoring();
  await page.goto('https://example.com');
  await page.waitForLoadState('networkidle');
  
  const report = {
    network: network.getSummary(),
    performance: await perf.getMetrics(),
    webVitals: await perf.getWebVitals(),
    resources: await perf.getResourceMetrics(),
    slowRequests: network.getSlowRequests(1000)
  };
  
  console.log(JSON.stringify(report, null, 2));
});
```

## Metrics Collected

### Network Metrics
- Total requests
- Failed requests
- Total data transferred
- Average response time
- Requests by type (XHR, fetch, document, etc.)
- Slow requests (>threshold)

### DevTools Metrics (Chromium only)
- DOM nodes count
- JS event listeners
- Layout count & duration
- Style recalculation count & duration
- Script execution duration
- JS heap size (used/total)

### Performance Metrics
- Load time
- DOM content loaded
- First Contentful Paint (FCP)
- Largest Contentful Paint (LCP)
- Cumulative Layout Shift (CLS)
- Time to Interactive (TTI)
- Total Blocking Time (TBT)

### Resource Metrics
- Resource name
- Duration
- Transfer size
- Resource type

## Best Practices

1. **Monitor in CI/CD** - Track performance trends
2. **Set thresholds** - Fail tests if metrics exceed limits
3. **Mock APIs** - Faster, more reliable tests
4. **Block resources** - Speed up test execution
5. **Track Web Vitals** - Ensure good user experience
6. **Identify bottlenecks** - Find slow requests/resources
7. **Memory monitoring** - Detect memory leaks

## Running Tests

```bash
npm test -- network-performance.spec.ts
```

---

**Complete Network & Performance Monitoring with NexusAI**
