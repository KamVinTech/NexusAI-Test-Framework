import { test, expect } from '@playwright/test';
import { AIClient } from '../../src/ai/AIClient';
import { LocatorHealer } from '../../src/ai/LocatorHealer';

test.describe('Gemini AI Integration Tests', () => {
  
  test('Verify Gemini AI provider is initialized', async () => {
    const aiClient = new AIClient();
    const providers = aiClient.getAvailableProviders();
    
    console.log('Available AI providers:', providers);
    expect(providers).toContain('gemini');
    expect(providers.length).toBeGreaterThan(0);
  });

  test('Test Gemini AI response generation', async () => {
    const aiClient = new AIClient();
    
    try {
      const response = await aiClient.generateResponse(
        'What is 2+2? Respond with just the number.',
        'gemini'
      );
      
      console.log('Gemini Response:', response.content);
      console.log('Provider:', response.provider);
      console.log('Confidence:', response.confidence);
      
      expect(response.provider).toBe('gemini');
      expect(response.content).toBeTruthy();
      expect(response.content.toLowerCase()).toContain('4');
    } catch (error) {
      console.error('Gemini AI test failed:', error);
      throw error;
    }
  });

  test('Test Gemini structured response (JSON)', async () => {
    const aiClient = new AIClient();
    
    const schema = {
      type: 'object',
      properties: {
        answer: { type: 'number' },
        explanation: { type: 'string' }
      }
    };
    
    try {
      const response = await aiClient.generateStructuredResponse(
        'What is 5+3? Provide answer as a number and a brief explanation.',
        schema,
        'gemini'
      );
      
      console.log('Structured Response:', JSON.stringify(response.content, null, 2));
      
      expect(response.provider).toBe('gemini');
      expect(response.content).toHaveProperty('answer');
      expect(response.content).toHaveProperty('explanation');
    } catch (error) {
      console.error('Structured response test failed:', error);
      throw error;
    }
  });

  test('Test AI-powered locator healing with Gemini', async ({ page }) => {
    await page.goto('https://www.myntra.com', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);
    
    const locatorHealer = new LocatorHealer();
    
    // Try to heal a broken locator
    const brokenLocator = '#non-existent-search-box';
    const description = 'Search input field for products';
    
    console.log('Testing locator healing with Gemini AI...');
    console.log('Broken locator:', brokenLocator);
    console.log('Description:', description);
    
    const healingResult = await locatorHealer.healLocator(
      page,
      brokenLocator,
      description
    );
    
    console.log('Healing Result:', {
      success: healingResult.success,
      originalLocator: healingResult.originalLocator,
      newLocator: healingResult.newLocator,
      confidence: healingResult.confidence,
      attemptsCount: healingResult.attempts.length
    });
    
    if (healingResult.success) {
      console.log('✓ AI successfully healed the locator!');
      console.log('New locator:', healingResult.newLocator);
      console.log('Strategy:', healingResult.strategy?.type);
      console.log('Reasoning:', healingResult.strategy?.reasoning);
    } else {
      console.log('✗ Healing failed, but AI attempted multiple strategies');
      console.log('Strategies tried:', healingResult.attempts.map(a => a.type).join(', '));
    }
    
    expect(healingResult.attempts.length).toBeGreaterThan(0);
  });

  test('Test AI failure analysis with Gemini', async ({ page }) => {
    const aiClient = new AIClient();
    
    // Simulate a test failure scenario
    const failureContext = {
      testName: 'Login test',
      errorMessage: 'Timeout waiting for element #login-button',
      pageUrl: 'https://example.com/login',
      screenshot: 'base64_screenshot_data'
    };
    
    const analysisPrompt = `
Analyze this test failure and provide insights:

Test: ${failureContext.testName}
Error: ${failureContext.errorMessage}
URL: ${failureContext.pageUrl}

Provide analysis in JSON format with:
- rootCause: string
- category: "locator" | "timing" | "network" | "assertion"
- suggestions: string[]
- confidence: number (0-1)
`;

    const schema = {
      type: 'object',
      properties: {
        rootCause: { type: 'string' },
        category: { type: 'string' },
        suggestions: { type: 'array', items: { type: 'string' } },
        confidence: { type: 'number' }
      }
    };
    
    try {
      const analysis = await aiClient.generateStructuredResponse(
        analysisPrompt,
        schema,
        'gemini'
      );
      
      console.log('AI Failure Analysis:', JSON.stringify(analysis.content, null, 2));
      
      expect(analysis.content).toHaveProperty('rootCause');
      expect(analysis.content).toHaveProperty('category');
      expect(analysis.content).toHaveProperty('suggestions');
      expect(Array.isArray(analysis.content.suggestions)).toBe(true);
      
      console.log('✓ Gemini AI successfully analyzed the failure');
    } catch (error) {
      console.error('Failure analysis test failed:', error);
      throw error;
    }
  });
});
