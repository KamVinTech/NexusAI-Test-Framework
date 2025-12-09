/**
 * AI-Powered Test Reporter
 * 
 * Purpose: Custom Playwright reporter that integrates AI analysis for test results
 * Features:
 * - Analyzes test failures using AI to identify root causes
 * - Generates comprehensive reports with AI insights and recommendations
 * - Provides failure categorization and optimization suggestions
 * - Creates both individual failure analysis and suite-wide insights
 * 
 * Usage: Automatically used by Playwright when configured in playwright.config.ts
 */

import { Reporter, TestCase, TestResult, FullResult } from '@playwright/test/reporter';
import { Logger } from './Logger';
import { AIAnalyzer } from '../ai/AIAnalyzer';
import { ConfigManager } from './ConfigManager';
import * as fs from 'fs';
import * as path from 'path';

export default class AIReporter implements Reporter {
  private logger: Logger;
  private aiAnalyzer: AIAnalyzer;
  private config: ConfigManager;
  private outputDir: string;
  private testResults: TestResult[] = [];

  constructor(options: { outputDir?: string } = {}) {
    this.logger = new Logger('AIReporter');
    this.aiAnalyzer = new AIAnalyzer();
    this.config = ConfigManager.getInstance();
    this.outputDir = options.outputDir || this.config.getReportConfig().reportDir;
    
    // Ensure output directory exists
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }
  }

  onBegin(): void {
    this.logger.info('AI Reporter initialized');
  }

  onTestBegin(test: TestCase): void {
    this.logger.logTestStart(test.title, 'unknown');
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    this.testResults.push(result);
    this.logger.logTestEnd(
      test.title, 
      result.status as 'passed' | 'failed' | 'skipped', 
      result.duration
    );

    // Analyze failures with AI
    if (result.status === 'failed' && this.config.getAIConfig().enableAIAnalysis) {
      this.analyzeFailure(test, result);
    }
  }

  async onEnd(result: FullResult): Promise<void> {
    this.logger.info('Generating AI-powered test report');
    
    const report = await this.generateAIReport();
    const reportPath = path.join(this.outputDir, 'ai-analysis-report.json');
    
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    this.logger.info(`AI report generated: ${reportPath}`);
  }

  private async analyzeFailure(test: TestCase, result: TestResult): Promise<void> {
    try {
      const failureData = {
        testName: test.title,
        error: result.error?.message || 'Unknown error',
        stack: result.error?.stack,
        attachments: result.attachments,
        duration: result.duration,
        retry: result.retry
      };

      const analysis = await this.aiAnalyzer.analyzeFailure(failureData);
      
      this.logger.logAIAction('failure_analysis', {
        testName: test.title,
        analysis: analysis.summary,
        suggestions: analysis.suggestions,
        confidence: analysis.confidence
      });

      // Save individual failure analysis
      const analysisPath = path.join(
        this.outputDir, 
        `failure-analysis-${test.title.replace(/[^a-zA-Z0-9]/g, '-')}.json`
      );
      
      fs.writeFileSync(analysisPath, JSON.stringify(analysis, null, 2));
      
    } catch (error) {
      this.logger.error('Failed to analyze test failure with AI', error);
    }
  }

  private async generateAIReport(): Promise<any> {
    const failedTests = this.testResults.filter(r => r.status === 'failed');
    const passedTests = this.testResults.filter(r => r.status === 'passed');
    
    const summary = {
      timestamp: new Date().toISOString(),
      totalTests: this.testResults.length,
      passed: passedTests.length,
      failed: failedTests.length,
      passRate: (passedTests.length / this.testResults.length) * 100,
      avgDuration: this.testResults.reduce((sum, r) => sum + r.duration, 0) / this.testResults.length
    };

    let aiInsights = null;
    
    if (failedTests.length > 0 && this.config.getAIConfig().enableAIAnalysis) {
      try {
        aiInsights = await this.aiAnalyzer.generateTestSuiteInsights({
          summary,
          failedTests: failedTests.map(r => ({
            error: r.error?.message,
            stack: r.error?.stack,
            duration: r.duration
          }))
        });
      } catch (error) {
        this.logger.error('Failed to generate AI insights', error);
      }
    }

    return {
      summary,
      aiInsights,
      recommendations: aiInsights?.recommendations || [],
      patterns: aiInsights?.patterns || [],
      generatedAt: new Date().toISOString()
    };
  }
}