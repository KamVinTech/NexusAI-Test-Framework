import { describe, it, expect } from 'vitest';
import { TestDataLoader } from '@/utils/TestDataLoader';

describe('TestDataLoader', () => {
  it('should load test data from JSON file', () => {
    const data = TestDataLoader.loadTestData();
    expect(data).toBeDefined();
    expect(data.users).toBeDefined();
  });

  it('should get user data by key', () => {
    const validUser = TestDataLoader.getUserData('validUser');
    expect(validUser).toBeDefined();
    expect(validUser.email).toBe('testuser@example.com');
  });

  it('should get environment config', () => {
    const devEnv = TestDataLoader.getEnvironment('development');
    expect(devEnv).toBeDefined();
    expect(devEnv.baseUrl).toContain('dev');
  });
});
