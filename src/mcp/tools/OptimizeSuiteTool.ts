import { MCPTool } from '../MCPServer';
import { Logger } from '../../core/Logger';
import { AIClient } from '../../ai/AIClient';
import * as fs from 'fs';
import * as path from 'path';

export class OptimizeSuiteTool implements MCPTool {
  name = 'optimize_suite';
  description = 'Analyze and optimize test suite performance and reliability using AI';
  parameters = {
    type: 'object',
    properties: {
      testDirectory: {
        type: 'string',
        description: 'Directory containing test files to analyze'
      },
      reportPath: {
        type: 'string',
        description: 'Path to test execution report (JSON format)'
      },
      optimizationType: {
        type: 'string',
        enum: ['performance', 'reliability', 'maintainability', 'all'],
        default: 'all',
        description: 'Type of optimization to focus on'
      },
      includePatterns: {
        type: 'array',
        items: { type: 'string' },
        description: 'File patterns to include in analysis'
      },
      excludePatterns: {
        type: 'array',
        items: { type: 'string' },
        description: 'File patterns to exclude from analysis'
      }
    },
    required: ['testDirectory']
  };

  private logger: Logger;
  private aiClient: AIClient;

  constructor() {
    this.logger = new Logger('OptimizeSuiteTool');
    this.aiClient = new AIClient();
  }

  async execute(params: {
    testDirectory: string;
    reportPath?: string;
    optimizationType?: string;
    includePatterns?: string[];
    excludePatterns?: string[];
  }): Promise<any> {
    this.logger.info(`Optimizing test suite in: ${params.testDirectory}`);

    try {
      // Analyze test files
      const testFiles = await this.findTestFiles(params.testDirectory, params.includePatterns, params.excludePatterns);
      const testAnalysis = await this.analyzeTestFiles(testFiles);
      
      // Load execution report if provided
      let executionData = null;
      if (params.reportPath && fs.existsSync(params.reportPath)) {
        executionData = JSON.parse(fs.readFileSync(params.reportPath, 'utf-8'));
      }

      // Generate optimization recommendations
      const prompt = this.buildOptimizationPrompt(testAnalysis, executionData, params.optimizationType);
      
      const response = await this.aiClient.generateStructuredResponse(
        prompt,
        this.getOptimizationSchema()
      );

      const optimization = response.content;

      this.logger.info('Test suite optimization analysis completed');

      return {
        success: true,
        analysis: {
          testFileCount: testFiles.length,
          totalTests: testAnalysis.totalTests,
          averageTestLength: testAnalysis.averageTestLength,
          complexityScore: testAnalysis.complexityScore
        },
        optimization: {
          performanceImprovements: optimization.performanceImprovements,
          reliabilityImprovements: optimization.reliabilityImprovements,
          maintainabilityImprovements: optimization.maintainabilityImprovements,
          codeRefactoring: optimization.codeRefactoring,
          architecturalChanges: optimization.architecturalChanges,
          prioritizedActions: optimization.prioritizedActions
        },
        estimatedImpact: optimization.estimatedImpact,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.logger.error('Test suite optimization failed', error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      };
    }
  }

  private async findTestFiles(directory: string, includePatterns?: string[], excludePatterns?: string[]): Promise<string[]> {
    const testFiles: string[] = [];
    
    const scanDirectory = (dir: string) => {
      const items = fs.readdirSync(dir);
      
      for (const item of items) {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);
        
        if (stat.isDirectory()) {
          scanDirectory(fullPath);
        } else if (this.isTestFile(item, includePatterns, excludePatterns)) {
          testFiles.push(fullPath);
        }
      }
    };

    scanDirectory(directory);
    return testFiles;
  }

  private isTestFile(filename: string, includePatterns?: string[], excludePatterns?: string[]): boolean {
    // Default test file patterns
    const defaultPatterns = ['.test.ts', '.spec.ts', '.test.js', '.spec.js'];
    
    const patterns = includePatterns || defaultPatterns;
    const isIncluded = patterns.some(pattern => filename.includes(pattern));
    
    if (!isIncluded) return false;
    
    if (excludePatterns) {
      const isExcluded = excludePatterns.some(pattern => filename.includes(pattern));
      if (isExcluded) return false;
    }
    
    return true;
  }

  private async analyzeTestFiles(testFiles: string[]): Promise<any> {
    let totalTests = 0;
    let totalLines = 0;
    let complexityScore = 0;
    const issues: string[] = [];
    const patterns: any[] = [];

    for (const file of testFiles) {
      try {
        const content = fs.readFileSync(file, 'utf-8');
        const lines = content.split('\n');
        totalLines += lines.length;

        // Count tests
        const testMatches = content.match(/test\(|it\(/g);
        if (testMatches) {
          totalTests += testMatches.length;
        }

        // Analyze complexity
        const complexity = this.calculateComplexity(content);
        complexityScore += complexity;

        // Identify common issues
        this.identifyIssues(content, file, issues);
        
      } catch (error) {
        this.logger.warn(`Failed to analyze file: ${file}`, error);
      }
    }

    return {
      totalTests,
      averageTestLength: totalLines / testFiles.length,
      complexityScore: complexityScore / testFiles.length,
      issues,
      patterns
    };
  }

  private calculateComplexity(content: string): number {
    let complexity = 0;
    
    // Count control structures
    complexity += (content.match(/if\s*\(/g) || []).length;
    complexity += (content.match(/for\s*\(/g) || []).length;
    complexity += (content.match(/while\s*\(/g) || []).length;
    complexity += (content.match(/switch\s*\(/g) || []).length;
    complexity += (content.match(/catch\s*\(/g) || []).length;
    
    // Count nested structures
    const nestedMatches = content.match(/\{\s*\n.*\{/g);
    if (nestedMatches) {
      complexity += nestedMatches.length * 2;
    }
    
    return complexity;
  }

  private identifyIssues(content: string, filePath: string, issues: string[]): void {
    // Check for common anti-patterns
    if (content.includes('sleep(') || content.includes('setTimeout(')) {
      issues.push(`Hard-coded waits found in ${filePath}`);
    }
    
    if (content.includes('page.waitForTimeout(')) {
      issues.push(`Fixed timeouts found in ${filePath}`);
    }
    
    if (!content.includes('expect(')) {
      issues.push(`No assertions found in ${filePath}`);
    }
    
    // Check for long test methods
    const testBlocks = content.split(/test\(|it\(/);
    testBlocks.forEach((block, index) => {
      if (index > 0 && block.split('\n').length > 50) {
        issues.push(`Long test method found in ${filePath}`);
      }
    });
  }

  private buildOptimizationPrompt(testAnalysis: any, executionData: any, optimizationType?: string): string {
    return `
You are an expert test automation architect. Analyze this test suite and provide comprehensive optimization recommendations.

Test Suite Analysis:
- Total Test Files: ${testAnalysis.totalTests}
- Average Test Length: ${testAnalysis.averageTestLength} lines
- Complexity Score: ${testAnalysis.complexityScore}
- Identified Issues: ${testAnalysis.issues.join(', ')}

${executionData ? `Execution Data:
- Pass Rate: ${executionData.passRate || 'N/A'}%
- Average Duration: ${executionData.avgDuration || 'N/A'}ms
- Failed Tests: ${executionData.failed || 0}
` : ''}

Optimization Focus: ${optimizationType || 'all'}

Provide detailed recommendations for:
1. Performance improvements (execution speed, resource usage)
2. Reliability improvements (flaky test reduction, stability)
3. Maintainability improvements (code quality, structure)
4. Code refactoring opportunities
5. Architectural changes
6. Prioritized action plan

Consider:
- Playwright best practices
- Test parallelization opportunities
- Locator optimization
- Test data management
- Page object improvements
- CI/CD optimization

Be specific and actionable in your recommendations.
`;
  }

  private getOptimizationSchema(): any {
    return {
      type: 'object',
      properties: {
        performanceImprovements: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              improvement: { type: 'string' },
              impact: { type: 'string', enum: ['low', 'medium', 'high'] },
              effort: { type: 'string', enum: ['low', 'medium', 'high'] },
              description: { type: 'string' }
            }
          }
        },
        reliabilityImprovements: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              improvement: { type: 'string' },
              impact: { type: 'string', enum: ['low', 'medium', 'high'] },
              effort: { type: 'string', enum: ['low', 'medium', 'high'] },
              description: { type: 'string' }
            }
          }
        },
        maintainabilityImprovements: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              improvement: { type: 'string' },
              impact: { type: 'string', enum: ['low', 'medium', 'high'] },
              effort: { type: 'string', enum: ['low', 'medium', 'high'] },
              description: { type: 'string' }
            }
          }
        },
        codeRefactoring: {
          type: 'array',
          items: { type: 'string' }
        },
        architecturalChanges: {
          type: 'array',
          items: { type: 'string' }
        },
        prioritizedActions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              action: { type: 'string' },
              priority: { type: 'number' },
              timeline: { type: 'string' },
              dependencies: { type: 'array', items: { type: 'string' } }
            }
          }
        },
        estimatedImpact: {
          type: 'object',
          properties: {
            performanceGain: { type: 'string' },
            reliabilityGain: { type: 'string' },
            maintenanceReduction: { type: 'string' }
          }
        }
      },
      required: ['performanceImprovements', 'reliabilityImprovements', 'maintainabilityImprovements', 'prioritizedActions']
    };
  }
}