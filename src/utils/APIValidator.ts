import { AxiosResponse } from 'axios';
import { expect } from '@playwright/test';

export class APIValidator {
  static validateStatus(response: AxiosResponse, expectedStatus: number) {
    expect(response.status).toBe(expectedStatus);
  }

  static validateSchema(data: any, schema: Record<string, string>) {
    Object.keys(schema).forEach(key => {
      expect(data).toHaveProperty(key);
      expect(typeof data[key]).toBe(schema[key]);
    });
  }

  static validateResponseTime(startTime: number, maxTime: number) {
    const duration = Date.now() - startTime;
    expect(duration).toBeLessThan(maxTime);
  }

  static validateHeaders(response: AxiosResponse, expectedHeaders: Record<string, string>) {
    Object.entries(expectedHeaders).forEach(([key, value]) => {
      expect(response.headers[key.toLowerCase()]).toBe(value);
    });
  }

  static validateArrayLength(data: any[], minLength: number, maxLength?: number) {
    expect(data.length).toBeGreaterThanOrEqual(minLength);
    if (maxLength) {
      expect(data.length).toBeLessThanOrEqual(maxLength);
    }
  }
}
