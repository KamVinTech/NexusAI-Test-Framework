/**
 * AI Test Failure Analyzer
 * 
 * Purpose: Intelligent analysis of test failures using AI to provide actionable insights
 * Features:
 * - Categorizes failures (locator, timing, network, assertion, environment)
 * - Root cause analysis with confidence scoring
 * - Code fix suggestions and optimization recommendations
 * - Test suite insights and pattern identification
 * 
 * Usage: Automatically used by AIReporter, or manually for failure analysis
 */

import { AIClient } from './AIClient';
import { Logger } from '../core/Logger';
import { ConfigManager } from '../core/ConfigManager';

export interface FailureAnalysis {
  summary: string;
  rootCause: string;
  category: 'locator' | 'timing' | 'network' | 'assertion' | 'environment' | 'unknown';
  confidence: number;
  suggestions: string[];
  codeChanges?: CodeChange[];
  relatedIssues?: string[];
}

export interface CodeChange {
  file: string;
  lineNumber?: number;
  originalCode: string;
  suggestedCode: string;
  reasoning: string;
}

export interface TestSuiteInsights {
  patterns: FailurePattern[];
  recommendations: string[];
  riskAreas: string[];
  optimizations: string[];
}

export interface FailurePattern {
  pattern: string;
  frequency: number;
  impact: 'low' | 'medium' | 'high';
  description: string;
}

export class AIAnalyzer {
  private aiClient: AIClient;
  private logger: Logger;
  private config: ConfigManager;

  constructor() {
    this.aiClient = new AIClient();
    this.logger = new Logger('AIAnalyzer');
    this.config = ConfigManager.getInstance();
  }

  async analyzeFailure(failureData: {
    testName: string;
    error: string;
    stack?: string;
    attachments?: any[];
    duration: number;
    retry: number;
  }): Promise<FailureAnalysis> {
    this.logger.info(`Analyzing failure for test: ${failureData.testName}`);

    const prompt = this.buildFailureAnalysisPrompt(failureData);
    
    try {
      const response = await this.aiClient.generateStructuredResponse(
        prompt,
        this.getFailureAnalysisSchema()
      );

      const analysis = response.content as FailureAnalysis;
      
      this.logger.logAIAction('failure_analysis', {
        testName: failureData.testName,
        category: analysis.category,
        confidence: analysis.confidence
      });

      return analysis;
    } catch (error) {
      this.logger.error('Failed to analyze failure with AI', error);
      return this.createFallbackAnalysis(failureData);
    }
  }

  async generateTestSuiteInsights(suiteData: {
    summary: any;
    failedTests: any[];
  }): Promise<TestSuiteInsights> {
    this.logger.info('Generating test suite insights');

    const prompt = this.buildSuiteInsightsPrompt(suiteData);
    
    try {
      const response = await this.aiClient.generateStructuredResponse(
        prompt,
        this.getSuiteInsightsSchema()
      );

      return response.content as TestSuiteInsights;
    } catch (error) {
      this.logger.error('Failed to generate suite insights', error);
      return {
        patterns: [],
        recommendations: ['Review failed tests manually'],
        riskAreas: ['Unknown areas need investigation'],
        optimizations: ['Consider adding more stable locators']
      };
    }
  }

  async suggestCodeFix(
    errorMessage: string,
    codeContext: string,
    fileName: string
  ): Promise<CodeChange[]> {
    const prompt = `
You are an expert Playwright automation engineer. Analyze this test failure and suggest specific code fixes.

File: ${fileName}
Error: ${errorMessage}

Code Context:
\`\`\`typescript
${codeContext}
\`\`\`

Please suggest specific code changes to fix this issue. Consider:
1. Locator improvements
2. Wait strategies
3. Error handling
4. Best practices

Respond with a JSON array of code changes:
[
  {
    "file": "filename",
    "lineNumber": 123,
    "originalCode": "current code",
    "suggestedCode": "improved code",
    "reasoning": "explanation of the fix"
  }
]
`;

    try {
      const response = await this.aiClient.generateStructuredResponse(
        prompt,
        {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              file: { type: 'string' },
              lineNumber: { type: 'number' },
              originalCode: { type: 'string' },
              suggestedCode: { type: 'string' },
              reasoning: { type: 'string' }
            }
          }
        }
      );

      return response.content;
    } catch (error) {
      this.logger.error('Failed to generate code fix suggestions', error);
      return [];
    }
  }

  async analyzePerformance(performanceData: {
    testDurations: number[];
    networkRequests: any[];
    resourceUsage: any;
  }): Promise<any> {
    const prompt = `
Analyze this test performance data and provide optimization recommendations:

Test Durations: ${performanceData.testDurations.join(', ')}ms
Average Duration: ${performanceData.testDurations.reduce((a, b) => a + b, 0) / performanceData.testDurations.length}ms
Network Requests: ${performanceData.networkRequests.length} requests

Identify:
1. Performance bottlenecks
2. Optimization opportunities
3. Best practices recommendations
4. Potential issues

Respond with JSON:
{
  "bottlenecks": ["list of identified bottlenecks"],
  "optimizations": ["list of optimization suggestions"],
  "recommendations": ["list of best practices"],
  "score": 0-100
}
`;

    try {
      const response = await this.aiClient.generateStructuredResponse(prompt, {
        type: 'object',
        properties: {
          bottlenecks: { type: 'array', items: { type: 'string' } },
          optimizations: { type: 'array', items: { type: 'string' } },
          recommendations: { type: 'array', items: { type: 'string' } },
          score: { type: 'number' }
        }
      });

      return response.content;
    } catch (error) {
      this.logger.error('Failed to analyze performance', error);
      return null;
    }
  }

  private buildFailureAnalysisPrompt(failureData: any): string {
    return `
You are an expert test automation engineer specializing in Playwright and web testing. Analyze this test failure and provide detailed insights.

Test Information:
- Test Name: ${failureData.testName}
- Error Message: ${failureData.error}
- Stack Trace: ${failureData.stack || 'Not available'}
- Duration: ${failureData.duration}ms
- Retry Attempt: ${failureData.retry}

Please analyze this failure and categorize it. Consider common Playwright issues:
1. Locator issues (element not found, changed selectors)
2. Timing issues (race conditions, slow loading)
3. Network issues (API failures, timeouts)
4. Assertion failures (unexpected values)
5. Environment issues (browser differences, viewport)

Provide:
1. A clear summary of what went wrong
2. The most likely root cause
3. Specific suggestions to fix the issue
4. Code changes if applicable
5. Your confidence level (0-1)

Be specific and actionable in your recommendations.
`;
  }

  private buildSuiteInsightsPrompt(suiteData: any): string {
    return `
Analyze this test suite execution data and provide strategic insights:

Test Suite Summary:
- Total Tests: ${suiteData.summary.totalTests}
- Passed: ${suiteData.summary.passed}
- Failed: ${suiteData.summary.failed}
- Pass Rate: ${suiteData.summary.passRate.toFixed(2)}%
- Average Duration: ${suiteData.summary.avgDuration.toFixed(2)}ms

Failed Test Errors:
${suiteData.failedTests.map((test: any, index: number) => 
  `${index + 1}. ${test.error || 'Unknown error'}`
).join('\n')}

Identify:
1. Common failure patterns
2. Areas of risk in the test suite
3. Optimization opportunities
4. Strategic recommendations for improvement

Focus on actionable insights that can improve test reliability and maintainability.
`;
  }

  private getFailureAnalysisSchema(): any {
    return {
      type: 'object',
      properties: {
        summary: { type: 'string' },
        rootCause: { type: 'string' },
        category: { 
          type: 'string',
          enum: ['locator', 'timing', 'network', 'assertion', 'environment', 'unknown']
        },
        confidence: { type: 'number', minimum: 0, maximum: 1 },
        suggestions: { 
          type: 'array',
          items: { type: 'string' }
        },
        codeChanges: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              file: { type: 'string' },
              lineNumber: { type: 'number' },
              originalCode: { type: 'string' },
              suggestedCode: { type: 'string' },
              reasoning: { type: 'string' }
            }
          }
        },
        relatedIssues: {
          type: 'array',
          items: { type: 'string' }
        }
      },
      required: ['summary', 'rootCause', 'category', 'confidence', 'suggestions']
    };
  }

  private getSuiteInsightsSchema(): any {
    return {
      type: 'object',
      properties: {
        patterns: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              pattern: { type: 'string' },
              frequency: { type: 'number' },
              impact: { type: 'string', enum: ['low', 'medium', 'high'] },
              description: { type: 'string' }
            }
          }
        },
        recommendations: {
          type: 'array',
          items: { type: 'string' }
        },
        riskAreas: {
          type: 'array',
          items: { type: 'string' }
        },
        optimizations: {
          type: 'array',
          items: { type: 'string' }
        }
      },
      required: ['patterns', 'recommendations', 'riskAreas', 'optimizations']
    };
  }

  private createFallbackAnalysis(failureData: any): FailureAnalysis {
    let category: FailureAnalysis['category'] = 'unknown';
    
    if (failureData.error.includes('locator') || failureData.error.includes('element')) {
      category = 'locator';
    } else if (failureData.error.includes('timeout') || failureData.error.includes('wait')) {
      category = 'timing';
    } else if (failureData.error.includes('network') || failureData.error.includes('fetch')) {
      category = 'network';
    } else if (failureData.error.includes('expect') || failureData.error.includes('assert')) {
      category = 'assertion';
    }

    return {
      summary: `Test failed with ${category} issue: ${failureData.error}`,
      rootCause: failureData.error,
      category,
      confidence: 0.5,
      suggestions: [
        'Review the error message and stack trace',
        'Check if locators are still valid',
        'Verify test data and environment setup',
        'Consider adding explicit waits'
      ]
    };
  }
}