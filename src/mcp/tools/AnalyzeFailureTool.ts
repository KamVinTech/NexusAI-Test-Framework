import { MCPTool } from '../MCPServer';
import { Logger } from '../../core/Logger';
import { AIAnalyzer } from '../../ai/AIAnalyzer';

export class AnalyzeFailureTool implements MCPTool {
  name = 'analyze_failure';
  description = 'Analyze test failures using AI to identify root causes and suggest fixes';
  parameters = {
    type: 'object',
    properties: {
      testName: {
        type: 'string',
        description: 'Name of the failed test'
      },
      errorMessage: {
        type: 'string',
        description: 'Error message from the test failure'
      },
      stackTrace: {
        type: 'string',
        description: 'Stack trace of the failure (optional)'
      },
      testDuration: {
        type: 'number',
        description: 'Duration of the test in milliseconds'
      },
      retryCount: {
        type: 'number',
        description: 'Number of retry attempts'
      },
      attachments: {
        type: 'array',
        items: { type: 'string' },
        description: 'Paths to screenshots, videos, or traces'
      }
    },
    required: ['testName', 'errorMessage']
  };

  private logger: Logger;
  private aiAnalyzer: AIAnalyzer;

  constructor() {
    this.logger = new Logger('AnalyzeFailureTool');
    this.aiAnalyzer = new AIAnalyzer();
  }

  async execute(params: {
    testName: string;
    errorMessage: string;
    stackTrace?: string;
    testDuration?: number;
    retryCount?: number;
    attachments?: string[];
  }): Promise<any> {
    this.logger.info(`Analyzing failure for test: ${params.testName}`);

    try {
      const failureData = {
        testName: params.testName,
        error: params.errorMessage,
        stack: params.stackTrace,
        duration: params.testDuration || 0,
        retry: params.retryCount || 0,
        attachments: params.attachments || []
      };

      const analysis = await this.aiAnalyzer.analyzeFailure(failureData);

      this.logger.info(`Failure analysis completed with ${analysis.confidence} confidence`);

      return {
        success: true,
        analysis: {
          summary: analysis.summary,
          rootCause: analysis.rootCause,
          category: analysis.category,
          confidence: analysis.confidence,
          suggestions: analysis.suggestions,
          codeChanges: analysis.codeChanges || [],
          relatedIssues: analysis.relatedIssues || []
        },
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.logger.error('Failure analysis failed', error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      };
    }
  }
}