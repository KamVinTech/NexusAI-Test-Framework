import { MCPTool } from '../MCPServer';
import { chromium } from '@playwright/test';
import { CodegenRecorder } from '../../codegen/CodegenRecorder';
import { Logger } from '../../core/Logger';

export class CodegenTool implements MCPTool {
  name = 'record_interactions';
  description = 'Record user interactions and generate test code with optimal locators';
  parameters = {
    type: 'object',
    properties: {
      url: { type: 'string', description: 'URL to navigate and record' },
      duration: { type: 'number', description: 'Recording duration in seconds', default: 60 },
      testName: { type: 'string', description: 'Name for generated test' }
    },
    required: ['url', 'testName']
  };

  private logger: Logger;

  constructor() {
    this.logger = new Logger('CodegenTool');
  }

  async execute(params: any): Promise<any> {
    const { url, duration = 60, testName } = params;
    
    this.logger.info(`Starting codegen recording for ${url}`);
    
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();
    
    const recorder = new CodegenRecorder();
    await recorder.startRecording(page);
    
    await page.goto(url);
    
    await new Promise(resolve => setTimeout(resolve, duration * 1000));
    
    const actions = recorder.stopRecording();
    const testCode = recorder.generateTest(testName);
    recorder.saveRecording(testName);
    
    await browser.close();
    
    return {
      success: true,
      actionsRecorded: actions.length,
      testCode,
      actions: actions.map(a => ({
        type: a.type,
        selector: a.selector,
        alternatives: a.suggestedLocators
      }))
    };
  }
}
