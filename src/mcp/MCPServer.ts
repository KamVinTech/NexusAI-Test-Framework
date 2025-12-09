/**
 * Model Context Protocol (MCP) Server
 * 
 * Purpose: WebSocket server implementing MCP for AI tool orchestration
 * Features:
 * - Real-time communication with external LLMs
 * - 8 specialized AI automation tools (run_test, heal_locator, etc.)
 * - Protocol-compliant message handling and error recovery
 * - Multi-client support with broadcast capabilities
 * 
 * Usage: Started via npm run mcp:server, connects LLMs on ws://localhost:3001
 */

import { Server } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { Logger } from '../core/Logger';
import { MCPToolRegistry } from './MCPToolRegistry';
import { ConfigManager } from '../core/ConfigManager';

export interface MCPMessage {
  id: string;
  method: string;
  params?: any;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}

export interface MCPTool {
  name: string;
  description: string;
  parameters: any;
  execute(params: any): Promise<any>;
}

export class MCPServer {
  private static instance: MCPServer;
  private server?: Server;
  private wsServer?: WebSocketServer;
  private logger: Logger;
  private toolRegistry: MCPToolRegistry;
  private config: ConfigManager;
  private clients: Set<WebSocket> = new Set();

  private constructor() {
    this.logger = new Logger('MCPServer');
    this.toolRegistry = new MCPToolRegistry();
    this.config = ConfigManager.getInstance();
  }

  public static getInstance(): MCPServer {
    if (!MCPServer.instance) {
      MCPServer.instance = new MCPServer();
    }
    return MCPServer.instance;
  }

  async start(port: number): Promise<void> {
    try {
      this.wsServer = new WebSocketServer({ port });
      
      this.wsServer.on('connection', (ws: WebSocket) => {
        this.handleConnection(ws);
      });

      this.wsServer.on('error', (error) => {
        this.logger.error('WebSocket server error', error);
      });

      this.logger.info(`MCP Server started on port ${port}`);
    } catch (error) {
      this.logger.error('Failed to start MCP Server', error);
      throw error;
    }
  }

  async stop(): Promise<void> {
    if (this.wsServer) {
      this.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.close();
        }
      });
      
      this.wsServer.close();
      this.logger.info('MCP Server stopped');
    }
  }

  private handleConnection(ws: WebSocket): void {
    this.clients.add(ws);
    this.logger.info('New MCP client connected');

    ws.on('message', async (data: Buffer) => {
      try {
        const message: MCPMessage = JSON.parse(data.toString());
        const response = await this.handleMessage(message);
        
        if (response) {
          ws.send(JSON.stringify(response));
        }
      } catch (error) {
        this.logger.error('Error handling MCP message', error);
        
        const errorResponse: MCPMessage = {
          id: 'unknown',
          method: 'error',
          error: {
            code: -32603,
            message: 'Internal error',
            data: error instanceof Error ? error.message : 'Unknown error'
          }
        };
        
        ws.send(JSON.stringify(errorResponse));
      }
    });

    ws.on('close', () => {
      this.clients.delete(ws);
      this.logger.info('MCP client disconnected');
    });

    ws.on('error', (error) => {
      this.logger.error('MCP client error', error);
      this.clients.delete(ws);
    });

    this.sendCapabilities(ws);
  }

  private async handleMessage(message: MCPMessage): Promise<MCPMessage | null> {
    this.logger.debug(`Received MCP message: ${message.method}`, { id: message.id });

    switch (message.method) {
      case 'initialize':
        return this.handleInitialize(message);
      
      case 'tools/list':
        return this.handleToolsList(message);
      
      case 'tools/call':
        return await this.handleToolCall(message);
      
      case 'ping':
        return {
          id: message.id,
          method: 'pong',
          result: { timestamp: Date.now() }
        };
      
      default:
        return {
          id: message.id,
          method: 'error',
          error: {
            code: -32601,
            message: `Method not found: ${message.method}`
          }
        };
    }
  }

  private handleInitialize(message: MCPMessage): MCPMessage {
    return {
      id: message.id,
      method: 'initialized',
      result: {
        protocolVersion: '1.0.0',
        capabilities: {
          tools: true,
          logging: true,
          prompts: false,
          resources: false
        },
        serverInfo: {
          name: 'AI Automation Framework MCP Server',
          version: '1.0.0'
        }
      }
    };
  }

  private handleToolsList(message: MCPMessage): MCPMessage {
    const tools = this.toolRegistry.getAllTools().map(tool => ({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.parameters
    }));

    return {
      id: message.id,
      method: 'tools/list',
      result: { tools }
    };
  }

  private async handleToolCall(message: MCPMessage): Promise<MCPMessage> {
    const { name, arguments: args } = message.params;
    
    try {
      const tool = this.toolRegistry.getTool(name);
      if (!tool) {
        return {
          id: message.id,
          method: 'error',
          error: {
            code: -32602,
            message: `Tool not found: ${name}`
          }
        };
      }

      this.logger.logMCPCall(name, args, null);
      
      const result = await tool.execute(args);
      
      this.logger.logMCPCall(name, args, result);

      return {
        id: message.id,
        method: 'tools/call',
        result: {
          content: [
            {
              type: 'text',
              text: typeof result === 'string' ? result : JSON.stringify(result, null, 2)
            }
          ]
        }
      };
    } catch (error) {
      this.logger.error(`Tool execution failed: ${name}`, error);
      
      return {
        id: message.id,
        method: 'error',
        error: {
          code: -32603,
          message: `Tool execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`
        }
      };
    }
  }

  private sendCapabilities(ws: WebSocket): void {
    const capabilities: MCPMessage = {
      id: 'capabilities',
      method: 'capabilities',
      result: {
        tools: this.toolRegistry.getAllTools().map(tool => ({
          name: tool.name,
          description: tool.description
        }))
      }
    };

    ws.send(JSON.stringify(capabilities));
  }

  public broadcastMessage(message: MCPMessage): void {
    const messageStr = JSON.stringify(message);
    
    this.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(messageStr);
      }
    });
  }

  public getConnectedClients(): number {
    return this.clients.size;
  }
}