import { MCPTool } from '../MCPServer';
import { Logger } from '../../core/Logger';
import { AIClient } from '../../ai/AIClient';
import * as fs from 'fs';
import * as path from 'path';

export class SummarizeLogsTool implements MCPTool {
  name = 'summarize_logs';
  description = 'Analyze and summarize test execution logs using AI';
  parameters = {
    type: 'object',
    properties: {
      logPath: {
        type: 'string',
        description: 'Path to log file or directory'
      },
      logType: {
        type: 'string',
        enum: ['test', 'error', 'combined', 'trace'],
        default: 'combined',
        description: 'Type of logs to analyze'
      },
      timeRange: {
        type: 'object',
        properties: {
          start: { type: 'string', description: 'Start time (ISO string)' },
          end: { type: 'string', description: 'End time (ISO string)' }
        },
        description: 'Time range for log analysis (optional)'
      },
      includePatterns: {
        type: 'array',
        items: { type: 'string' },
        description: 'Patterns to include in analysis'
      },
      excludePatterns: {
        type: 'array',
        items: { type: 'string' },
        description: 'Patterns to exclude from analysis'
      }
    },
    required: ['logPath']
  };

  private logger: Logger;
  private aiClient: AIClient;

  constructor() {
    this.logger = new Logger('SummarizeLogsTool');
    this.aiClient = new AIClient();
  }

  async execute(params: {
    logPath: string;
    logType?: string;
    timeRange?: { start: string; end: string };
    includePatterns?: string[];
    excludePatterns?: string[];
  }): Promise<any> {
    this.logger.info(`Summarizing logs from: ${params.logPath}`);

    try {
      const logContent = await this.readLogs(params);
      
      if (!logContent || logContent.trim().length === 0) {
        return {
          success: false,
          error: 'No log content found or logs are empty',
          timestamp: new Date().toISOString()
        };
      }

      const prompt = this.buildLogAnalysisPrompt(logContent, params);
      
      const response = await this.aiClient.generateStructuredResponse(
        prompt,
        this.getLogSummarySchema()
      );

      const summary = response.content;

      this.logger.info('Log summarization completed');

      return {
        success: true,
        summary: {
          overview: summary.overview,
          keyFindings: summary.keyFindings,
          errorPatterns: summary.errorPatterns,
          recommendations: summary.recommendations,
          statistics: summary.statistics,
          timeline: summary.timeline
        },
        logPath: params.logPath,
        analyzedLines: logContent.split('\n').length,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.logger.error('Log summarization failed', error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      };
    }
  }

  private async readLogs(params: any): Promise<string> {
    const logPath = params.logPath;
    
    if (!fs.existsSync(logPath)) {
      throw new Error(`Log path does not exist: ${logPath}`);
    }

    const stat = fs.statSync(logPath);
    let logContent = '';

    if (stat.isFile()) {
      logContent = fs.readFileSync(logPath, 'utf-8');
    } else if (stat.isDirectory()) {
      // Read all log files in directory
      const files = fs.readdirSync(logPath)
        .filter(file => file.endsWith('.log'))
        .map(file => path.join(logPath, file));
      
      for (const file of files) {
        const content = fs.readFileSync(file, 'utf-8');
        logContent += `\n=== ${path.basename(file)} ===\n${content}\n`;
      }
    }

    // Apply time range filter if specified
    if (params.timeRange) {
      logContent = this.filterByTimeRange(logContent, params.timeRange);
    }

    // Apply include/exclude patterns
    if (params.includePatterns || params.excludePatterns) {
      logContent = this.filterByPatterns(logContent, params.includePatterns, params.excludePatterns);
    }

    // Limit content size to avoid token limits
    const maxLength = 50000; // ~50KB
    if (logContent.length > maxLength) {
      const lines = logContent.split('\n');
      const truncatedLines = lines.slice(-Math.floor(maxLength / 50)); // Approximate line count
      logContent = truncatedLines.join('\n');
    }

    return logContent;
  }

  private filterByTimeRange(content: string, timeRange: { start: string; end: string }): string {
    const startTime = new Date(timeRange.start);
    const endTime = new Date(timeRange.end);
    
    const lines = content.split('\n');
    const filteredLines = lines.filter(line => {
      // Extract timestamp from log line (assuming ISO format)
      const timestampMatch = line.match(/\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/);
      if (timestampMatch) {
        const lineTime = new Date(timestampMatch[0]);
        return lineTime >= startTime && lineTime <= endTime;
      }
      return true; // Include lines without timestamps
    });
    
    return filteredLines.join('\n');
  }

  private filterByPatterns(content: string, includePatterns?: string[], excludePatterns?: string[]): string {
    const lines = content.split('\n');
    
    let filteredLines = lines;
    
    if (includePatterns && includePatterns.length > 0) {
      filteredLines = filteredLines.filter(line =>
        includePatterns.some(pattern => line.includes(pattern))
      );
    }
    
    if (excludePatterns && excludePatterns.length > 0) {
      filteredLines = filteredLines.filter(line =>
        !excludePatterns.some(pattern => line.includes(pattern))
      );
    }
    
    return filteredLines.join('\n');
  }

  private buildLogAnalysisPrompt(logContent: string, params: any): string {
    return `
You are an expert test automation engineer analyzing test execution logs. Provide a comprehensive summary and analysis of the following logs:

Log Type: ${params.logType || 'combined'}
Log Content:
\`\`\`
${logContent}
\`\`\`

Analyze the logs and provide:
1. Overview of the test execution
2. Key findings and patterns
3. Error patterns and their frequency
4. Actionable recommendations
5. Statistics (pass/fail rates, timing, etc.)
6. Timeline of significant events

Focus on:
- Test failures and their root causes
- Performance issues
- Flaky test patterns
- Infrastructure problems
- Trends and patterns

Be specific and actionable in your recommendations.
`;
  }

  private getLogSummarySchema(): any {
    return {
      type: 'object',
      properties: {
        overview: {
          type: 'string',
          description: 'High-level summary of the log analysis'
        },
        keyFindings: {
          type: 'array',
          items: { type: 'string' },
          description: 'Most important findings from the logs'
        },
        errorPatterns: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              pattern: { type: 'string' },
              frequency: { type: 'number' },
              severity: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
              description: { type: 'string' }
            }
          },
          description: 'Identified error patterns'
        },
        recommendations: {
          type: 'array',
          items: { type: 'string' },
          description: 'Actionable recommendations'
        },
        statistics: {
          type: 'object',
          properties: {
            totalTests: { type: 'number' },
            passedTests: { type: 'number' },
            failedTests: { type: 'number' },
            averageDuration: { type: 'number' },
            errorCount: { type: 'number' }
          },
          description: 'Statistical summary'
        },
        timeline: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              timestamp: { type: 'string' },
              event: { type: 'string' },
              description: { type: 'string' }
            }
          },
          description: 'Timeline of significant events'
        }
      },
      required: ['overview', 'keyFindings', 'recommendations']
    };
  }
}