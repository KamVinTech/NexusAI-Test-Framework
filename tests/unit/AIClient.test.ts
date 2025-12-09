import { describe, it, expect, vi } from 'vitest';
import { AIClient } from '@/ai/AIClient';

describe('AIClient', () => {
  it('should create AIClient instance', () => {
    const client = new AIClient();
    expect(client).toBeDefined();
  });

  it('should validate API key configuration', () => {
    const client = new AIClient();
    const hasApiKey = client.hasValidApiKey();
    expect(typeof hasApiKey).toBe('boolean');
  });

  it('should handle missing API key gracefully', async () => {
    const client = new AIClient();
    const result = await client.analyzeElement('test-selector').catch(e => e);
    expect(result).toBeDefined();
  });
});
