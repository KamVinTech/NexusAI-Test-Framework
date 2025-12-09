# REST API Testing Guide

## Overview

NexusAI provides comprehensive REST API testing capabilities with validation, schema checking, and performance monitoring.

## Core Components

### 1. APIClient
**File**: `src/utils/APIClient.ts`

```typescript
import { APIClient } from '@/utils/APIClient';

const api = new APIClient('https://api.example.com');

// GET request
const users = await api.get('/users');

// POST request
const created = await api.post('/users', { name: 'John' });

// PUT request
const updated = await api.put('/users/1', { name: 'Jane' });

// DELETE request
const deleted = await api.delete('/users/1');

// Authentication
api.setAuthToken('your-jwt-token');
```

### 2. APIValidator
**File**: `src/utils/APIValidator.ts`

```typescript
import { APIValidator } from '@/utils/APIValidator';

// Validate status code
APIValidator.validateStatus(response, 200);

// Validate response schema
APIValidator.validateSchema(response.data, {
  id: 'number',
  name: 'string',
  email: 'string'
});

// Validate response time
APIValidator.validateResponseTime(startTime, 2000); // Max 2s

// Validate headers
APIValidator.validateHeaders(response, {
  'content-type': 'application/json'
});

// Validate array length
APIValidator.validateArrayLength(response.data, 1, 100);
```

### 3. APITestHelper
**File**: `src/utils/APITestHelper.ts`

```typescript
import { APITestHelper } from '@/utils/APITestHelper';

const helper = new APITestHelper(apiClient);

// Test single endpoint
await helper.testEndpoint({
  method: 'GET',
  url: '/users/1',
  expectedStatus: 200,
  schema: { id: 'number', name: 'string' },
  maxResponseTime: 2000
});

// Test complete CRUD
await helper.testCRUD('users', 
  { name: 'John' },  // Create data
  { name: 'Jane' }   // Update data
);
```

## Test Examples

### Basic CRUD Operations

```typescript
test('CRUD operations', async () => {
  const api = new APIClient('https://api.example.com');
  
  // Create
  const created = await api.post('/users', { name: 'John' });
  expect(created.status).toBe(201);
  
  // Read
  const user = await api.get(`/users/${created.data.id}`);
  expect(user.data.name).toBe('John');
  
  // Update
  const updated = await api.put(`/users/${created.data.id}`, { name: 'Jane' });
  expect(updated.data.name).toBe('Jane');
  
  // Delete
  const deleted = await api.delete(`/users/${created.data.id}`);
  expect(deleted.status).toBe(200);
});
```

### Schema Validation

```typescript
test('Validate response schema', async () => {
  const response = await api.get('/users/1');
  
  APIValidator.validateSchema(response.data, {
    id: 'number',
    name: 'string',
    email: 'string',
    phone: 'string',
    website: 'string'
  });
});
```

### Performance Testing

```typescript
test('Response time under 2 seconds', async () => {
  const startTime = Date.now();
  await api.get('/users');
  APIValidator.validateResponseTime(startTime, 2000);
});
```

### Authentication

```typescript
test('Authenticated requests', async () => {
  const api = new APIClient('https://api.example.com');
  
  // Login
  const login = await api.post('/auth/login', {
    email: 'user@example.com',
    password: 'password'
  });
  
  // Set token
  api.setAuthToken(login.data.token);
  
  // Make authenticated request
  const profile = await api.get('/profile');
  expect(profile.status).toBe(200);
});
```

### Error Handling

```typescript
test('Handle 404 errors', async () => {
  try {
    await api.get('/invalid-endpoint');
  } catch (error: any) {
    expect(error.response.status).toBe(404);
  }
});

test('Handle validation errors', async () => {
  try {
    await api.post('/users', { /* invalid data */ });
  } catch (error: any) {
    expect(error.response.status).toBe(422);
    expect(error.response.data).toHaveProperty('errors');
  }
});
```

### Query Parameters

```typescript
test('Filter with query params', async () => {
  const response = await api.get('/users', {
    params: {
      role: 'admin',
      status: 'active',
      page: 1,
      limit: 10
    }
  });
  
  expect(response.status).toBe(200);
  expect(response.data.length).toBeLessThanOrEqual(10);
});
```

### Pagination

```typescript
test('Paginated results', async () => {
  const page1 = await api.get('/users', { 
    params: { page: 1, limit: 10 } 
  });
  
  const page2 = await api.get('/users', { 
    params: { page: 2, limit: 10 } 
  });
  
  expect(page1.data).not.toEqual(page2.data);
});
```

### Headers Validation

```typescript
test('Validate response headers', async () => {
  const response = await api.get('/users');
  
  APIValidator.validateHeaders(response, {
    'content-type': 'application/json',
    'x-api-version': 'v1'
  });
});
```

## Running API Tests

```bash
# Run all API tests
npm run test:api

# Run specific test file
npm run test:api -- rest-api-advanced.spec.ts

# Run with specific tag
npm run test:api -- --grep @smoke
```

## Best Practices

1. **Use APIClient** - Centralized HTTP client with logging
2. **Validate schemas** - Ensure response structure
3. **Check response times** - Monitor performance
4. **Test error cases** - 4xx and 5xx responses
5. **Use authentication** - Test protected endpoints
6. **Test pagination** - Verify data consistency
7. **Validate headers** - Check content-type, cache, etc.
8. **Mock external APIs** - Use test doubles for dependencies

## CI/CD Integration

API tests run automatically in Jenkins pipeline:

```groovy
stage('API Tests') {
    steps {
        sh 'npm run test:api'
    }
}
```

## Test Data

Store API test data in `config/test-data.json`:

```json
{
  "api": {
    "baseUrl": "https://api.example.com",
    "endpoints": {
      "users": "/users",
      "posts": "/posts"
    },
    "testUser": {
      "email": "test@example.com",
      "password": "password123"
    }
  }
}
```

---

**Complete REST API Testing with NexusAI**
