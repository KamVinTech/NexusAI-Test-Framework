import { APIClient } from './APIClient';
import { APIValidator } from './APIValidator';

export class APITestHelper {
  constructor(private client: APIClient) {}

  async testEndpoint(config: {
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
    url: string;
    data?: any;
    expectedStatus: number;
    schema?: Record<string, string>;
    maxResponseTime?: number;
  }) {
    const startTime = Date.now();
    
    let response;
    switch (config.method) {
      case 'GET':
        response = await this.client.get(config.url);
        break;
      case 'POST':
        response = await this.client.post(config.url, config.data);
        break;
      case 'PUT':
        response = await this.client.put(config.url, config.data);
        break;
      case 'DELETE':
        response = await this.client.delete(config.url);
        break;
      case 'PATCH':
        response = await this.client.put(config.url, config.data);
        break;
    }

    APIValidator.validateStatus(response, config.expectedStatus);
    
    if (config.schema) {
      APIValidator.validateSchema(response.data, config.schema);
    }
    
    if (config.maxResponseTime) {
      APIValidator.validateResponseTime(startTime, config.maxResponseTime);
    }

    return response;
  }

  async testCRUD(resource: string, createData: any, updateData: any) {
    // Create
    const created = await this.client.post<{ id: string | number }>(`/${resource}`, createData);
    APIValidator.validateStatus(created, 201);
    const id = created.data.id;

    // Update
    const updated = await this.client.put(`/${resource}/${id}`, updateData);
    APIValidator.validateStatus(updated, 200);

    // Delete
    const deleted = await this.client.delete(`/${resource}/${id}`);
    APIValidator.validateStatus(deleted, 200);

    return { created, updated, deleted };
  }
}
