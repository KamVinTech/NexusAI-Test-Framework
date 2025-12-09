import { describe, it, expect, beforeEach } from 'vitest';
import { ConfigManager } from '@/core/ConfigManager';

describe('ConfigManager', () => {
  let configManager: ConfigManager;

  beforeEach(() => {
    configManager = ConfigManager.getInstance();
  });

  it('should return singleton instance', () => {
    const instance1 = ConfigManager.getInstance();
    const instance2 = ConfigManager.getInstance();
    expect(instance1).toBe(instance2);
  });

  it('should get configuration value', () => {
    const baseUrl = configManager.get('baseURL');
    expect(baseUrl).toBeDefined();
  });

  it('should return default value when key not found', () => {
    const value = configManager.get('nonExistentKey', 'defaultValue');
    expect(value).toBe('defaultValue');
  });
});
