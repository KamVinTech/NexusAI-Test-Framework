import { MCPTool } from './MCPServer';
import { RunTestTool } from './tools/RunTestTool';
import { HealLocatorTool } from './tools/HealLocatorTool';
import { AnalyzeFailureTool } from './tools/AnalyzeFailureTool';
import { SummarizeLogsTool } from './tools/SummarizeLogsTool';
import { UpdateLocatorsTool } from './tools/UpdateLocatorsTool';
import { GenerateTestTool } from './tools/GenerateTestTool';
import { OptimizeSuiteTool } from './tools/OptimizeSuiteTool';
import { InspectDOMTool } from './tools/InspectDOMTool';
import { CodegenTool } from './tools/CodegenTool';
import { Logger } from '../core/Logger';

export class MCPToolRegistry {
  private tools: Map<string, MCPTool> = new Map();
  private logger: Logger;

  constructor() {
    this.logger = new Logger('MCPToolRegistry');
    this.registerDefaultTools();
  }

  private registerDefaultTools(): void {
    const defaultTools = [
      new RunTestTool(),
      new HealLocatorTool(),
      new AnalyzeFailureTool(),
      new SummarizeLogsTool(),
      new UpdateLocatorsTool(),
      new GenerateTestTool(),
      new OptimizeSuiteTool(),
      new InspectDOMTool(),
      new CodegenTool()
    ];

    defaultTools.forEach(tool => {
      this.registerTool(tool);
    });

    this.logger.info(`Registered ${defaultTools.length} MCP tools`);
  }

  public registerTool(tool: MCPTool): void {
    this.tools.set(tool.name, tool);
    this.logger.debug(`Registered MCP tool: ${tool.name}`);
  }

  public unregisterTool(name: string): boolean {
    const removed = this.tools.delete(name);
    if (removed) {
      this.logger.debug(`Unregistered MCP tool: ${name}`);
    }
    return removed;
  }

  public getTool(name: string): MCPTool | undefined {
    return this.tools.get(name);
  }

  public getAllTools(): MCPTool[] {
    return Array.from(this.tools.values());
  }

  public getToolNames(): string[] {
    return Array.from(this.tools.keys());
  }

  public hasTool(name: string): boolean {
    return this.tools.has(name);
  }

  public getToolCount(): number {
    return this.tools.size;
  }
}