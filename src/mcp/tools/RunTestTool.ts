import { MCPTool } from '../MCPServer';
import { Logger } from '../../core/Logger';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export class RunTestTool implements MCPTool {
  name = 'run_test';
  description = 'Execute Playwright tests with specified parameters';
  parameters = {
    type: 'object',
    properties: {
      testFile: {
        type: 'string',
        description: 'Path to the test file to run'
      },
      testName: {
        type: 'string',
        description: 'Specific test name to run (optional)'
      },
      browser: {
        type: 'string',
        enum: ['chromium', 'firefox', 'webkit'],
        description: 'Browser to run tests on'
      },
      headed: {
        type: 'boolean',
        description: 'Run tests in headed mode'
      },
      debug: {
        type: 'boolean',
        description: 'Run tests in debug mode'
      },
      workers: {
        type: 'number',
        description: 'Number of parallel workers'
      }
    },
    required: ['testFile']
  };

  private logger: Logger;

  constructor() {
    this.logger = new Logger('RunTestTool');
  }

  async execute(params: {
    testFile: string;
    testName?: string;
    browser?: string;
    headed?: boolean;
    debug?: boolean;
    workers?: number;
  }): Promise<any> {
    this.logger.info(`Executing test: ${params.testFile}`);

    try {
      let command = 'npx playwright test';
      
      // Add test file
      command += ` ${params.testFile}`;
      
      // Add test name filter if specified
      if (params.testName) {
        command += ` --grep "${params.testName}"`;
      }
      
      // Add browser
      if (params.browser) {
        command += ` --project=${params.browser}`;
      }
      
      // Add headed mode
      if (params.headed) {
        command += ' --headed';
      }
      
      // Add debug mode
      if (params.debug) {
        command += ' --debug';
      }
      
      // Add workers
      if (params.workers) {
        command += ` --workers=${params.workers}`;
      }

      this.logger.debug(`Executing command: ${command}`);
      
      const { stdout, stderr } = await execAsync(command, {
        timeout: 300000, // 5 minutes timeout
        maxBuffer: 1024 * 1024 * 10 // 10MB buffer
      });

      const result = {
        success: true,
        command,
        stdout,
        stderr,
        timestamp: new Date().toISOString()
      };

      this.logger.info('Test execution completed successfully');
      return result;

    } catch (error: any) {
      this.logger.error('Test execution failed', error);
      
      return {
        success: false,
        command: error.cmd || 'unknown',
        stdout: error.stdout || '',
        stderr: error.stderr || error.message,
        exitCode: error.code,
        timestamp: new Date().toISOString()
      };
    }
  }
}