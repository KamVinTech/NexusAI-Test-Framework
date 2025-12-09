# Advanced Features

## 1. API Testing

**File**: `src/utils/APIClient.ts`

```typescript
import { APIClient } from '@/utils/APIClient';

const api = new APIClient('https://api.example.com');
api.setAuthToken('your-token');

const response = await api.get('/users');
const created = await api.post('/users', { name: 'John' });
```

**Example**: `tests/api/api-example.spec.ts`

## 2. Visual Regression Testing

**File**: `src/utils/VisualTesting.ts`

```typescript
import { VisualTesting } from '@/utils/VisualTesting';

const visual = new VisualTesting(page);
await visual.compareScreenshot('homepage');
await visual.compareElement('.header', 'header');
```

## 3. Performance Monitoring

**File**: `src/utils/PerformanceMonitor.ts`

```typescript
import { PerformanceMonitor } from '@/utils/PerformanceMonitor';

const perf = new PerformanceMonitor(page);
const metrics = await perf.getMetrics();
await perf.assertLoadTime(3000); // Max 3s
```

## 4. Accessibility Testing

**File**: `src/utils/AccessibilityTester.ts`

```typescript
import { AccessibilityTester } from '@/utils/AccessibilityTester';

const a11y = new AccessibilityTester(page);
const violations = await a11y.checkAccessibility();
```

## 5. Test Data Generation

**File**: `src/utils/DataGenerator.ts`

```typescript
import { DataGenerator } from '@/utils/DataGenerator';

const email = DataGenerator.randomEmail();
const name = DataGenerator.randomName();
const phone = DataGenerator.randomPhone();
const uuid = DataGenerator.uuid();
```

## 6. Docker Support

**Build & Run**:
```bash
docker build -t nexusai-tests .
docker run -e OPENAI_API_KEY=key nexusai-tests

# Or use docker-compose
docker-compose up
```

## 7. Mobile Testing

**Playwright Config**:
```typescript
{
  name: 'mobile-chrome',
  use: { ...devices['Pixel 5'] }
},
{
  name: 'mobile-safari',
  use: { ...devices['iPhone 12'] }
}
```

## 8. Parallel Execution

```bash
# Run tests in parallel
npm test -- --workers=4

# Shard tests across machines
npm test -- --shard=1/3
npm test -- --shard=2/3
npm test -- --shard=3/3
```

## 9. Test Retry & Flaky Tests

**Playwright Config**:
```typescript
retries: process.env.CI ? 2 : 0
```

**Per-test retry**:
```typescript
test('flaky test', async ({ page }) => {
  test.fixme(); // Skip
  test.slow(); // 3x timeout
});
```

## 10. Custom Fixtures

```typescript
import { test as base } from '@playwright/test';

const test = base.extend({
  apiClient: async ({}, use) => {
    const client = new APIClient('https://api.example.com');
    await use(client);
  }
});
```

## Test Organization

```
tests/
├── api/          # API tests
├── e2e/          # End-to-end tests
├── integration/  # Integration tests
├── unit/         # Unit tests
└── visual/       # Visual regression tests
```

## Best Practices

1. **Isolate tests** - Each test should be independent
2. **Use fixtures** - Share setup logic
3. **Mock external services** - Avoid flaky tests
4. **Tag tests** - `@smoke`, `@regression`
5. **Monitor performance** - Track metrics
6. **Check accessibility** - Include a11y tests
7. **Visual testing** - Catch UI regressions
8. **API testing** - Test backend separately

---

**Complete Automation Coverage with NexusAI**
