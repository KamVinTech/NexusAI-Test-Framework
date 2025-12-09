import { test, expect } from '@playwright/test';
import { APIClient } from '../../src/utils/APIClient';

test.describe('API Tests', () => {
  let apiClient: APIClient;

  test.beforeAll(() => {
    apiClient = new APIClient('https://jsonplaceholder.typicode.com');
  });

  test('GET request - fetch users', async () => {
    const response = await apiClient.get('/users');
    expect(response.status).toBe(200);
    expect(response.data).toBeInstanceOf(Array);
  });

  test('POST request - create user', async () => {
    const userData = { name: 'Test User', email: 'test@example.com' };
    const response = await apiClient.post('/users', userData);
    expect(response.status).toBe(201);
    expect(response.data).toHaveProperty('id');
  });

  test('PUT request - update user', async () => {
    const response = await apiClient.put('/users/1', { name: 'Updated Name' });
    expect(response.status).toBe(200);
  });

  test('DELETE request - delete user', async () => {
    const response = await apiClient.delete('/users/1');
    expect(response.status).toBe(200);
  });
});
