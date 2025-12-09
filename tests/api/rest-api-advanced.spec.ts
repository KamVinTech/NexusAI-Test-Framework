import { test, expect } from '@playwright/test';
import { APIClient } from '../../src/utils/APIClient';
import { APIValidator } from '../../src/utils/APIValidator';
import { APITestHelper } from '../../src/utils/APITestHelper';

test.describe('REST API Advanced Tests', () => {
  let apiClient: APIClient;
  let apiHelper: APITestHelper;

  test.beforeAll(() => {
    apiClient = new APIClient('https://jsonplaceholder.typicode.com');
    apiHelper = new APITestHelper(apiClient);
  });

  test('Schema validation', async () => {
    const response = await apiClient.get('/users/1');
    
    APIValidator.validateSchema(response.data, {
      id: 'number',
      name: 'string',
      email: 'string',
      username: 'string'
    });
  });

  test('Response time validation', async () => {
    const startTime = Date.now();
    await apiClient.get('/users');
    APIValidator.validateResponseTime(startTime, 2000); // Max 2s
  });

  test('Headers validation', async () => {
    const response = await apiClient.get('/users');
    APIValidator.validateHeaders(response, {
      'content-type': 'application/json; charset=utf-8'
    });
  });

  test('Array length validation', async () => {
    const response = await apiClient.get<any[]>('/users');
    APIValidator.validateArrayLength(response.data, 1, 100);
  });

  test('Complete CRUD operations', async () => {
    const createData = { 
      title: 'Test Post', 
      body: 'Test Body', 
      userId: 1 
    };
    const updateData = { 
      title: 'Updated Post' 
    };

    const results = await apiHelper.testCRUD('posts', createData, updateData);
    
    expect(results.created.data).toHaveProperty('id');
  });

  test('Endpoint testing with helper', async () => {
    await apiHelper.testEndpoint({
      method: 'GET',
      url: '/posts/1',
      expectedStatus: 200,
      schema: { id: 'number', title: 'string', body: 'string' },
      maxResponseTime: 2000
    });
  });

  test('Authentication with token', async () => {
    const testClient = new APIClient('https://jsonplaceholder.typicode.com');
    testClient.setAuthToken('test-token-123');
    const response = await testClient.get('/posts');
    expect(response.config.headers?.Authorization).toBe('Bearer test-token-123');
  });

  test('Error handling - 404', async () => {
    await expect(async () => {
      await apiClient.get('/invalid-endpoint');
    }).rejects.toThrow();
  });

  test('Query parameters', async () => {
    const response = await apiClient.get('/posts', { 
      params: { userId: 1 } 
    });
    expect(response.status).toBe(200);
    expect(response.data).toBeInstanceOf(Array);
  });

  test('Pagination testing', async () => {
    const page1 = await apiClient.get<any[]>('/posts', { params: { _page: 1, _limit: 10 } });
    const page2 = await apiClient.get<any[]>('/posts', { params: { _page: 2, _limit: 10 } });
    
    expect(page1.data.length).toBeLessThanOrEqual(10);
    expect(page2.data.length).toBeLessThanOrEqual(10);
    expect(page1.data[0].id).not.toBe(page2.data[0].id);
  });
});
