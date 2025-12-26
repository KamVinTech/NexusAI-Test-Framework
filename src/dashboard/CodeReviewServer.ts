import * as fs from 'fs';
import * as path from 'path';

interface FileChange {
  path: string;
  type: 'added' | 'modified' | 'deleted';
  timestamp: string;
  size: number;
  extension: string;
}

interface CodeReviewItem {
  file: string;
  issues: Array<{
    line: number;
    severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
    category: string;
    message: string;
    suggestion?: string;
    aiConfidence?: number;
    fixable?: boolean;
  }>;
  metrics: {
    complexity: number;
    maintainability: number;
    testCoverage: number;
    codeSmells: number;
    performance: number;
    security: number;
    duplication: number;
  };
  aiInsights: {
    summary: string;
    recommendations: string[];
    riskScore: number;
    refactoringPriority: 'low' | 'medium' | 'high' | 'critical';
  };
  lastReviewed: string;
}

export class CodeReviewServer {
  private fileChanges: Map<string, FileChange> = new Map();
  private reviewQueue: Set<string> = new Set();
  private wsClients: Set<any> = new Set();
  private watcherActive: boolean = false;
  private aiAnalysisCache: Map<string, any> = new Map();
  private securityPatterns: RegExp[] = [
    /password\s*=\s*["'][^"']+["']/i,
    /api[_-]?key\s*=\s*["'][^"']+["']/i,
    /secret\s*=\s*["'][^"']+["']/i,
    /token\s*=\s*["'][^"']+["']/i
  ];

  constructor(private rootDir: string) {
    this.rootDir = path.resolve(rootDir);
  }

  startWatching(wsServer?: any): void {
    if (this.watcherActive) {
      console.log('📁 Code Review Server: Already watching');
      return;
    }

    this.watcherActive = true;
    console.log('📁 Code Review Server: Starting file watcher...');
    this.simulateFileWatching(wsServer);
  }

  private simulateFileWatching(wsServer?: any): void {
    const commonFiles = [
      'tests/e2e/login.spec.ts',
      'tests/e2e/dashboard.spec.ts',
      'tests/api/auth.api.spec.ts',
      'src/pages/LoginPage.ts',
      'src/utils/helpers.ts',
      'src/core/BasePage.ts',
      'playwright.config.ts',
      'package.json'
    ];

    commonFiles.forEach((file, index) => {
      setTimeout(() => {
        this.handleFileChange(file, 'added', wsServer);
      }, index * 500);
    });

    setInterval(() => {
      if (!this.watcherActive) return;
      
      if (Math.random() > 0.7) {
        const file = commonFiles[Math.floor(Math.random() * commonFiles.length)];
        const changeType = Math.random() > 0.8 ? 'added' : 'modified';
        this.handleFileChange(file, changeType, wsServer);
      }
    }, 8000);
  }

  private handleFileChange(filePath: string, type: 'added' | 'modified' | 'deleted', wsServer?: any): void {
    const extension = path.extname(filePath);
    const size = this.getFileSize(filePath);

    const change: FileChange = {
      path: filePath,
      type,
      timestamp: new Date().toISOString(),
      size,
      extension
    };

    this.fileChanges.set(filePath, change);
    this.reviewQueue.add(filePath);

    this.broadcastToClients(wsServer, {
      type: 'file_change',
      change
    });

    if (type !== 'deleted') {
      setTimeout(() => this.reviewFile(filePath, wsServer), 1500);
    }
  }

  private getFileSize(filePath: string): number {
    try {
      const fullPath = path.join(this.rootDir, filePath);
      if (fs.existsSync(fullPath)) {
        return fs.statSync(fullPath).size;
      }
    } catch (error) {
      // Ignore errors, return simulated size
    }
    return Math.floor(Math.random() * 5000) + 1000;
  }

  private async reviewFile(filePath: string, wsServer?: any): Promise<void> {
    try {
      let content = '';
      
      try {
        const fullPath = path.join(this.rootDir, filePath);
        if (fs.existsSync(fullPath)) {
          content = fs.readFileSync(fullPath, 'utf-8');
        } else {
          content = this.generateSampleContent(filePath);
        }
      } catch (error) {
        content = this.generateSampleContent(filePath);
      }

      const review = this.analyzeCode(filePath, content);
      this.reviewQueue.delete(filePath);

      this.broadcastToClients(wsServer, {
        type: 'code_review',
        review
      });
    } catch (error) {
      console.error(`Error reviewing file ${filePath}:`, error);
    }
  }

  private generateSampleContent(filePath: string): string {
    const extension = path.extname(filePath);
    
    if (extension === '.ts' || extension === '.js') {
      return `
// Sample content for ${filePath}
import { test, expect } from '@playwright/test';

test('sample test', async ({ page }) => {
  // TODO: Implement test logic
  console.log('Debug message');
  const element: any = await page.locator('#test');
  await expect(element).toBeVisible();
});

// This is a very long line that exceeds the recommended 120 character limit and should be flagged by the code review
      `;
    }
    
    return `// Sample content for ${filePath}`;
  }

  private analyzeCode(filePath: string, content: string): CodeReviewItem {
    const lines = content.split('\n');
    const issues: CodeReviewItem['issues'] = [];
    const extension = path.extname(filePath);

    // Basic code quality checks
    lines.forEach((line, index) => {
      const trimmedLine = line.trim();
      if (!trimmedLine) return;

      if (trimmedLine.includes('console.log')) {
        issues.push({
          line: index + 1,
          severity: 'low',
          category: 'Code Quality',
          message: 'Remove console.log statement',
          suggestion: 'Use proper logging framework',
          aiConfidence: 95,
          fixable: true
        });
      }

      if (trimmedLine.includes('TODO') || trimmedLine.includes('FIXME')) {
        issues.push({
          line: index + 1,
          severity: 'info',
          category: 'Technical Debt',
          message: 'Unresolved TODO/FIXME comment',
          suggestion: 'Address the issue or create a proper ticket',
          aiConfidence: 80,
          fixable: false
        });
      }

      if (line.length > 120) {
        issues.push({
          line: index + 1,
          severity: 'low',
          category: 'Formatting',
          message: `Line exceeds 120 characters (${line.length})`,
          suggestion: 'Break into multiple lines for better readability',
          aiConfidence: 100,
          fixable: true
        });
      }

      if (extension === '.ts' && trimmedLine.includes(': any')) {
        issues.push({
          line: index + 1,
          severity: 'medium',
          category: 'Type Safety',
          message: 'Avoid using "any" type',
          suggestion: 'Use specific types, interfaces, or generics',
          aiConfidence: 90,
          fixable: true
        });
      }
    });

    // Add advanced analysis
    const performanceIssues = this.detectPerformanceIssues(content);
    const securityIssues = this.detectSecurityVulnerabilities(content);
    
    issues.push(...performanceIssues, ...securityIssues);
    
    const metrics = this.calculateAdvancedMetrics(content, issues);
    const aiInsights = this.generateAIInsights(filePath, issues);

    return {
      file: filePath,
      issues,
      metrics,
      aiInsights,
      lastReviewed: new Date().toISOString()
    };
  }

  private detectPerformanceIssues(content: string): CodeReviewItem['issues'] {
    const issues: CodeReviewItem['issues'] = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      if (line.includes('for (') && line.includes('await ')) {
        issues.push({
          line: index + 1,
          severity: 'medium',
          category: 'Performance',
          message: 'Avoid await in loops - use Promise.all() instead',
          suggestion: 'Use Promise.all() or Promise.allSettled() for concurrent operations',
          aiConfidence: 85,
          fixable: true
        });
      }
      
      if (line.includes('JSON.parse') && !line.includes('try')) {
        issues.push({
          line: index + 1,
          severity: 'high',
          category: 'Error Handling',
          message: 'JSON.parse without error handling',
          suggestion: 'Wrap JSON.parse in try-catch block',
          aiConfidence: 90,
          fixable: true
        });
      }
    });
    
    return issues;
  }

  private detectSecurityVulnerabilities(content: string): CodeReviewItem['issues'] {
    const issues: CodeReviewItem['issues'] = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      this.securityPatterns.forEach(pattern => {
        if (pattern.test(line)) {
          issues.push({
            line: index + 1,
            severity: 'critical',
            category: 'Security',
            message: 'Potential credential exposure detected',
            suggestion: 'Move sensitive data to environment variables',
            aiConfidence: 95,
            fixable: false
          });
        }
      });
      
      if (line.includes('document.write') || line.includes('innerHTML =')) {
        issues.push({
          line: index + 1,
          severity: 'high',
          category: 'Security',
          message: 'XSS vulnerability - unsafe DOM manipulation',
          suggestion: 'Use textContent or sanitize input',
          aiConfidence: 88,
          fixable: true
        });
      }
    });
    
    return issues;
  }

  private calculateAdvancedMetrics(content: string, issues: CodeReviewItem['issues']): CodeReviewItem['metrics'] {
    const lines = content.split('\n').filter(line => line.trim().length > 0);
    const linesOfCode = lines.length;
    
    const complexityKeywords = ['if', 'else', 'for', 'while', 'switch', 'case', 'catch', 'try'];
    let complexity = 1;
    lines.forEach(line => {
      complexityKeywords.forEach(keyword => {
        if (line.includes(keyword)) complexity++;
      });
    });
    complexity = Math.min(100, (complexity / linesOfCode) * 100);
    
    const performanceIssues = issues.filter(i => i.category === 'Performance').length;
    const performance = Math.max(0, 100 - (performanceIssues * 15));
    
    const securityIssues = issues.filter(i => i.category === 'Security').length;
    const security = Math.max(0, 100 - (securityIssues * 20));
    
    const uniqueLines = new Set(lines.map(line => line.trim())).size;
    const duplication = Math.max(0, 100 - ((lines.length - uniqueLines) / lines.length) * 100);
    
    return {
      complexity: Math.round(complexity),
      maintainability: Math.max(1, Math.min(100, 100 - (issues.length * 2))),
      testCoverage: Math.floor(Math.random() * 30) + 70,
      codeSmells: issues.filter(i => ['medium', 'high', 'critical'].includes(i.severity)).length,
      performance: Math.round(performance),
      security: Math.round(security),
      duplication: Math.round(duplication)
    };
  }

  private generateAIInsights(filePath: string, issues: CodeReviewItem['issues']): CodeReviewItem['aiInsights'] {
    const criticalIssues = issues.filter(i => i.severity === 'critical').length;
    const highIssues = issues.filter(i => i.severity === 'high').length;
    const securityIssues = issues.filter(i => i.category === 'Security').length;
    
    let riskScore = (criticalIssues * 10) + (highIssues * 5) + (securityIssues * 8);
    riskScore = Math.min(100, riskScore);
    
    const recommendations = [];
    if (criticalIssues > 0) recommendations.push('Address critical security vulnerabilities immediately');
    if (highIssues > 2) recommendations.push('Refactor complex functions to improve maintainability');
    if (securityIssues > 0) recommendations.push('Implement security best practices');
    if (issues.length > 10) recommendations.push('Consider breaking down this file into smaller modules');
    
    const priority = riskScore > 70 ? 'critical' : riskScore > 40 ? 'high' : riskScore > 20 ? 'medium' : 'low';
    
    return {
      summary: `File has ${issues.length} issues with ${criticalIssues} critical and ${highIssues} high severity items`,
      recommendations,
      riskScore,
      refactoringPriority: priority
    };
  }

  private broadcastToClients(wsServer: any, message: any): void {
    try {
      if (wsServer && wsServer.clients) {
        wsServer.clients.forEach((client: any) => {
          if (client.readyState === 1) {
            client.send(JSON.stringify(message));
          }
        });
      }
    } catch (error) {
      console.error('Error broadcasting to clients:', error);
    }
  }

  getFileChanges(): FileChange[] {
    return Array.from(this.fileChanges.values());
  }

  getReviewQueue(): string[] {
    return Array.from(this.reviewQueue);
  }

  clearReviewQueue(): void {
    this.reviewQueue.clear();
  }

  stopWatching(): void {
    this.watcherActive = false;
    console.log('📁 Code Review Server: Stopped watching');
  }

  isWatching(): boolean {
    return this.watcherActive;
  }

  getReviewedFiles(): CodeReviewItem[] {
    return Array.from(this.fileChanges.values())
      .filter(change => change.type !== 'deleted')
      .slice(0, 10)
      .map(change => ({
        file: change.path,
        issues: [],
        metrics: {
          complexity: Math.floor(Math.random() * 30) + 70,
          maintainability: Math.floor(Math.random() * 20) + 80,
          testCoverage: Math.floor(Math.random() * 40) + 60,
          codeSmells: Math.floor(Math.random() * 3),
          performance: Math.floor(Math.random() * 20) + 80,
          security: Math.floor(Math.random() * 25) + 75,
          duplication: Math.floor(Math.random() * 15) + 85
        },
        aiInsights: {
          summary: 'AI analysis completed',
          recommendations: ['Optimize performance', 'Enhance security'],
          riskScore: Math.floor(Math.random() * 30) + 10,
          refactoringPriority: 'low' as const
        },
        lastReviewed: change.timestamp
      }));
  }
}