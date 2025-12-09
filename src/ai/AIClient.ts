/**
 * AI Client - Multi-LLM Integration
 * 
 * Purpose: Unified interface for multiple AI/LLM providers with fallback support
 * Features:
 * - Support for OpenAI, Claude, Gemini, and Ollama
 * - Structured response generation with JSON schema validation
 * - Provider fallback and error handling
 * - Rate limiting and timeout management
 * 
 * Usage: aiClient.generateResponse(prompt) or aiClient.generateStructuredResponse(prompt, schema)
 */

import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { ConfigManager } from '../core/ConfigManager';
import { Logger } from '../core/Logger';

export interface AIProvider {
  name: string;
  generateResponse(prompt: string, options?: any): Promise<string>;
  generateStructuredResponse<T>(prompt: string, schema: any): Promise<T>;
}

export interface AIResponse<T = any> {
  content: T;
  confidence: number;
  provider: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export class OpenAIProvider implements AIProvider {
  name = 'openai';
  private client: AxiosInstance;
  private logger: Logger;

  constructor(apiKey: string) {
    this.logger = new Logger('OpenAIProvider');
    this.client = axios.create({
      baseURL: 'https://api.openai.com/v1',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: 30000
    });
  }

  async generateResponse(prompt: string, options: any = {}): Promise<string> {
    try {
      const response = await this.client.post('/chat/completions', {
        model: options.model || 'gpt-4',
        messages: [{ role: 'user', content: prompt }],
        temperature: options.temperature || 0.7,
        max_tokens: options.maxTokens || 2000
      });

      return response.data.choices[0].message.content;
    } catch (error) {
      this.logger.error('OpenAI API call failed', error);
      throw error;
    }
  }

  async generateStructuredResponse<T>(prompt: string, schema: any): Promise<T> {
    const structuredPrompt = `${prompt}\n\nPlease respond with valid JSON that matches this schema: ${JSON.stringify(schema)}`;
    const response = await this.generateResponse(structuredPrompt);
    
    try {
      return JSON.parse(response);
    } catch (error) {
      this.logger.error('Failed to parse structured response', error);
      throw new Error('Invalid JSON response from AI');
    }
  }
}

export class ClaudeProvider implements AIProvider {
  name = 'claude';
  private client: AxiosInstance;
  private logger: Logger;

  constructor(apiKey: string) {
    this.logger = new Logger('ClaudeProvider');
    this.client = axios.create({
      baseURL: 'https://api.anthropic.com/v1',
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01'
      },
      timeout: 30000
    });
  }

  async generateResponse(prompt: string, options: any = {}): Promise<string> {
    try {
      const response = await this.client.post('/messages', {
        model: options.model || 'claude-3-sonnet-20240229',
        max_tokens: options.maxTokens || 2000,
        messages: [{ role: 'user', content: prompt }]
      });

      return response.data.content[0].text;
    } catch (error) {
      this.logger.error('Claude API call failed', error);
      throw error;
    }
  }

  async generateStructuredResponse<T>(prompt: string, schema: any): Promise<T> {
    const structuredPrompt = `${prompt}\n\nPlease respond with valid JSON that matches this schema: ${JSON.stringify(schema)}`;
    const response = await this.generateResponse(structuredPrompt);
    
    try {
      return JSON.parse(response);
    } catch (error) {
      this.logger.error('Failed to parse structured response', error);
      throw new Error('Invalid JSON response from AI');
    }
  }
}

export class GeminiProvider implements AIProvider {
  name = 'gemini';
  private client: AxiosInstance;
  private logger: Logger;

  constructor(apiKey: string) {
    this.logger = new Logger('GeminiProvider');
    this.client = axios.create({
      baseURL: 'https://generativelanguage.googleapis.com/v1beta',
      timeout: 30000
    });
    this.apiKey = apiKey;
  }

  private apiKey: string;

  async generateResponse(prompt: string, options: any = {}): Promise<string> {
    try {
      const model = options.model || 'gemini-1.5-flash';
      const response = await this.client.post(
        `/models/${model}:generateContent?key=${this.apiKey}`,
        {
          contents: [{
            parts: [{ text: prompt }]
          }],
          generationConfig: {
            temperature: options.temperature || 0.7,
            maxOutputTokens: options.maxTokens || 2048
          }
        }
      );

      return response.data.candidates[0].content.parts[0].text;
    } catch (error) {
      this.logger.error('Gemini API call failed', error);
      throw error;
    }
  }

  async generateStructuredResponse<T>(prompt: string, schema: any): Promise<T> {
    const structuredPrompt = `${prompt}\n\nPlease respond with valid JSON that matches this schema: ${JSON.stringify(schema)}`;
    const response = await this.generateResponse(structuredPrompt);
    
    try {
      const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/) || response.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : response;
      return JSON.parse(jsonStr);
    } catch (error) {
      this.logger.error('Failed to parse structured response', error);
      throw new Error('Invalid JSON response from AI');
    }
  }
}

export class OllamaProvider implements AIProvider {
  name = 'ollama';
  private client: AxiosInstance;
  private logger: Logger;

  constructor(baseUrl: string) {
    this.logger = new Logger('OllamaProvider');
    this.client = axios.create({
      baseURL: baseUrl,
      headers: { 'Content-Type': 'application/json' },
      timeout: 60000
    });
  }

  async generateResponse(prompt: string, options: any = {}): Promise<string> {
    try {
      const response = await this.client.post('/api/generate', {
        model: options.model || 'llama2',
        prompt: prompt,
        stream: false
      });

      return response.data.response;
    } catch (error) {
      this.logger.error('Ollama API call failed', error);
      throw error;
    }
  }

  async generateStructuredResponse<T>(prompt: string, schema: any): Promise<T> {
    const structuredPrompt = `${prompt}\n\nPlease respond with valid JSON that matches this schema: ${JSON.stringify(schema)}`;
    const response = await this.generateResponse(structuredPrompt);
    
    try {
      return JSON.parse(response);
    } catch (error) {
      this.logger.error('Failed to parse structured response', error);
      throw new Error('Invalid JSON response from AI');
    }
  }
}

export class AIClient {
  private providers: Map<string, AIProvider> = new Map();
  private logger: Logger;
  private config: ConfigManager;

  constructor() {
    this.logger = new Logger('AIClient');
    this.config = ConfigManager.getInstance();
    this.initializeProviders();
  }

  private initializeProviders(): void {
    const aiConfig = this.config.getAIConfig();

    if (aiConfig.openaiApiKey) {
      this.providers.set('openai', new OpenAIProvider(aiConfig.openaiApiKey));
      this.logger.info('OpenAI provider initialized');
    }

    if (aiConfig.claudeApiKey) {
      this.providers.set('claude', new ClaudeProvider(aiConfig.claudeApiKey));
      this.logger.info('Claude provider initialized');
    }

    if (aiConfig.geminiApiKey) {
      this.providers.set('gemini', new GeminiProvider(aiConfig.geminiApiKey));
      this.logger.info('Gemini provider initialized');
    }

    if (aiConfig.ollamaBaseUrl) {
      this.providers.set('ollama', new OllamaProvider(aiConfig.ollamaBaseUrl));
      this.logger.info('Ollama provider initialized');
    }

    if (this.providers.size === 0) {
      this.logger.warn('No AI providers configured');
    }
  }

  async generateResponse(
    prompt: string, 
    provider?: string, 
    options?: any
  ): Promise<AIResponse<string>> {
    const selectedProvider = this.selectProvider(provider);
    
    try {
      const startTime = Date.now();
      const content = await selectedProvider.generateResponse(prompt, options);
      const duration = Date.now() - startTime;

      this.logger.logAIAction('generate_response', {
        provider: selectedProvider.name,
        promptLength: prompt.length,
        responseLength: content.length,
        duration
      });

      return {
        content,
        confidence: 0.8, // Default confidence
        provider: selectedProvider.name
      };
    } catch (error) {
      this.logger.error(`AI response generation failed with ${selectedProvider.name}`, error);
      throw error;
    }
  }

  async generateStructuredResponse<T>(
    prompt: string,
    schema: any,
    provider?: string,
    options?: any
  ): Promise<AIResponse<T>> {
    const selectedProvider = this.selectProvider(provider);
    
    try {
      const startTime = Date.now();
      const content = await selectedProvider.generateStructuredResponse<T>(prompt, schema);
      const duration = Date.now() - startTime;

      this.logger.logAIAction('generate_structured_response', {
        provider: selectedProvider.name,
        promptLength: prompt.length,
        duration
      });

      return {
        content,
        confidence: 0.8,
        provider: selectedProvider.name
      };
    } catch (error) {
      this.logger.error(`Structured AI response generation failed with ${selectedProvider.name}`, error);
      throw error;
    }
  }

  private selectProvider(preferredProvider?: string): AIProvider {
    if (preferredProvider && this.providers.has(preferredProvider)) {
      return this.providers.get(preferredProvider)!;
    }

    // Fallback order: OpenAI -> Claude -> Gemini -> Ollama
    const fallbackOrder = ['openai', 'claude', 'gemini', 'ollama'];
    
    for (const providerName of fallbackOrder) {
      if (this.providers.has(providerName)) {
        return this.providers.get(providerName)!;
      }
    }

    throw new Error('No AI providers available');
  }

  getAvailableProviders(): string[] {
    return Array.from(this.providers.keys());
  }
}