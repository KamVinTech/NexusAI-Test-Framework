import { MCPTool } from '../MCPServer';
import { Logger } from '../../core/Logger';
import { AIClient } from '../../ai/AIClient';
import * as fs from 'fs';
import * as path from 'path';

export class GenerateTestTool implements MCPTool {
  name = 'generate_test';
  description = 'Generate new Playwright tests using AI based on requirements or existing page structure';
  parameters = {
    type: 'object',
    properties: {
      testName: {
        type: 'string',
        description: 'Name for the new test'
      },
      description: {
        type: 'string',
        description: 'Description of what the test should do'
      },
      url: {
        type: 'string',
        description: 'URL of the page to test'
      },
      pageObjectPath: {
        type: 'string',
        description: 'Path to existing page object (optional)'
      },
      testType: {
        type: 'string',
        enum: ['e2e', 'component', 'api', 'visual'],
        default: 'e2e',
        description: 'Type of test to generate'
      },
      outputPath: {
        type: 'string',
        description: 'Output path for the generated test file'
      }
    },
    required: ['testName', 'description', 'url']
  };

  private logger: Logger;
  private aiClient: AIClient;

  constructor() {
    this.logger = new Logger('GenerateTestTool');
    this.aiClient = new AIClient();
  }

  async execute(params: {
    testName: string;
    description: string;
    url: string;
    pageObjectPath?: string;
    testType?: string;
    outputPath?: string;
  }): Promise<any> {
    this.logger.info(`Generating test: ${params.testName}`);

    try {
      // Read existing page object if provided
      let pageObjectContent = '';
      if (params.pageObjectPath && fs.existsSync(params.pageObjectPath)) {
        pageObjectContent = fs.readFileSync(params.pageObjectPath, 'utf-8');
      }

      const prompt = this.buildTestGenerationPrompt(params, pageObjectContent);
      
      const response = await this.aiClient.generateStructuredResponse(
        prompt,
        this.getTestGenerationSchema()
      );

      const generatedTest = response.content;

      // Save the generated test if output path is provided
      if (params.outputPath) {
        const outputDir = path.dirname(params.outputPath);
        if (!fs.existsSync(outputDir)) {
          fs.mkdirSync(outputDir, { recursive: true });
        }
        
        fs.writeFileSync(params.outputPath, generatedTest.testCode);
        this.logger.info(`Test saved to: ${params.outputPath}`);
      }

      return {
        success: true,
        testCode: generatedTest.testCode,
        pageObjectCode: generatedTest.pageObjectCode,
        testSteps: generatedTest.testSteps,
        locators: generatedTest.locators,
        outputPath: params.outputPath,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.logger.error('Test generation failed', error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      };
    }
  }

  private buildTestGenerationPrompt(params: any, pageObjectContent: string): string {
    return `
You are an expert Playwright test automation engineer. Generate a comprehensive test based on the following requirements:

Test Requirements:
- Test Name: ${params.testName}
- Description: ${params.description}
- URL: ${params.url}
- Test Type: ${params.testType || 'e2e'}

${pageObjectContent ? `Existing Page Object:\n\`\`\`typescript\n${pageObjectContent}\n\`\`\`` : ''}

Generate a complete Playwright test that includes:
1. Proper imports and setup
2. Test structure with describe/test blocks
3. Page object pattern usage
4. Proper assertions
5. Error handling
6. Comments explaining the test steps

If no page object exists, also generate a basic page object class.

Follow Playwright best practices:
- Use proper locator strategies
- Include proper waits
- Use meaningful assertions
- Handle potential race conditions
- Include proper cleanup

The test should be production-ready and follow TypeScript best practices.
`;
  }

  private getTestGenerationSchema(): any {
    return {
      type: 'object',
      properties: {
        testCode: {
          type: 'string',
          description: 'Complete TypeScript test code'
        },
        pageObjectCode: {
          type: 'string',
          description: 'Page object class code (if needed)'
        },
        testSteps: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of test steps'
        },
        locators: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              selector: { type: 'string' },
              description: { type: 'string' }
            }
          },
          description: 'List of locators used in the test'
        }
      },
      required: ['testCode', 'testSteps']
    };
  }
}