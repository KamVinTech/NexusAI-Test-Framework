import { FullConfig } from '@playwright/test';
import { Logger } from './Logger';
import { MCPServer } from '../mcp/MCPServer';

const logger = new Logger('GlobalTeardown');

async function globalTeardown(config: FullConfig): Promise<void> {
  logger.info('Starting global teardown');
  
  try {
    // Stop MCP Server
    const mcpServer = MCPServer.getInstance();
    await mcpServer.stop();
    logger.info('MCP Server stopped');
  } catch (error) {
    logger.error('Error stopping MCP Server', error);
  }

  logger.info('Global teardown completed');
}

export default globalTeardown;