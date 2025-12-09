# Unit Testing with Vitest

## Overview

NexusAI Test Framework uses **Vitest** for fast, TypeScript-native unit testing.

## Quick Start

```bash
# Run unit tests
npm run test:unit

# Run with UI
npm run test:unit:ui

# Run with coverage
npm run test:unit:coverage
```

## Configuration

**File**: `vitest.config.ts`

```typescript
- Test files: tests/unit/**/*.test.ts
- Environment: Node.js
- Coverage: V8 provider
- Path alias: @ → ./src
```

## Writing Tests

### Basic Test Structure

```typescript
import { describe, it, expect } from 'vitest';
import { YourClass } from '@/path/to/class';

describe('YourClass', () => {
  it('should do something', () => {
    const result = YourClass.method();
    expect(result).toBe(expected);
  });
});
```

### Using Mocks

```typescript
import { vi } from 'vitest';

const mockFn = vi.fn();
mockFn.mockReturnValue('mocked value');
```

### Async Tests

```typescript
it('should handle async operations', async () => {
  const result = await asyncFunction();
  expect(result).toBeDefined();
});
```

## Test Organization

```
tests/unit/
├── ConfigManager.test.ts
├── TestDataLoader.test.ts
├── AIClient.test.ts
└── [component].test.ts
```

## Coverage Reports

Coverage reports are generated in `coverage/` directory:
- HTML report: `coverage/index.html`
- JSON report: `coverage/coverage.json`

## CI Integration

Unit tests run automatically in Jenkins pipeline before E2E tests.

## Best Practices

- Test one thing per test
- Use descriptive test names
- Mock external dependencies
- Aim for 80%+ coverage on core modules
- Keep tests fast and isolated

## Available Matchers

```typescript
expect(value).toBe(expected)
expect(value).toEqual(expected)
expect(value).toBeDefined()
expect(value).toBeNull()
expect(value).toBeTruthy()
expect(value).toContain(item)
expect(fn).toThrow()
```

## Watch Mode

```bash
npm run test:unit -- --watch
```

---

**Fast, TypeScript-Native Unit Testing with Vitest**
