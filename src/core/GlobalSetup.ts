import { FullConfig } from '@playwright/test';
import { Logger } from './Logger';
import { ConfigManager } from './ConfigManager';
import { MCPServer } from '../mcp/MCPServer';
import * as fs from 'fs';

const logger = new Logger('GlobalSetup');

async function globalSetup(config: FullConfig): Promise<void> {
  logger.info('Starting global setup');
  
  const configManager = ConfigManager.getInstance();
  
  // Create necessary directories
  const dirs = ['logs', 'test-results', 'ai-reports', 'recordings'];
  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      logger.info(`Created directory: ${dir}`);
    }
  });

  // Start MCP Server if enabled
  const mcpConfig = configManager.getMCPConfig();
  if (mcpConfig.enableTools) {
    try {
      const mcpServer = MCPServer.getInstance();
      await mcpServer.start(mcpConfig.serverPort);
      logger.info(`MCP Server started on port ${mcpConfig.serverPort}`);
    } catch (error) {
      logger.error('Failed to start MCP Server', error);
      logger.warn('Tests will continue without MCP Server functionality');
    }
  }

  // Validate AI configuration
  const aiConfig = configManager.getAIConfig();
  if (aiConfig.enableSelfHealing || aiConfig.enableAIAnalysis) {
    const hasApiKey = aiConfig.openaiApiKey || aiConfig.claudeApiKey || aiConfig.geminiApiKey;
    if (!hasApiKey) {
      logger.warn('AI features enabled but no API keys configured. AI features will be limited.');
    } else {
      logger.info('AI features enabled and configured');
    }
  }

  logger.info('Global setup completed');
}

export default globalSetup;