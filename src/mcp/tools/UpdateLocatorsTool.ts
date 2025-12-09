import { MCPTool } from '../MCPServer';
import { Logger } from '../../core/Logger';
import * as fs from 'fs';
import * as path from 'path';

export class UpdateLocatorsTool implements MCPTool {
  name = 'update_locators';
  description = 'Update locators in page object files based on healing results';
  parameters = {
    type: 'object',
    properties: {
      filePath: {
        type: 'string',
        description: 'Path to the page object file to update'
      },
      locatorUpdates: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            oldLocator: { type: 'string' },
            newLocator: { type: 'string' },
            confidence: { type: 'number' },
            reasoning: { type: 'string' }
          },
          required: ['oldLocator', 'newLocator']
        },
        description: 'Array of locator updates to apply'
      },
      createBackup: {
        type: 'boolean',
        default: true,
        description: 'Whether to create a backup of the original file'
      },
      minConfidence: {
        type: 'number',
        default: 0.8,
        description: 'Minimum confidence threshold for applying updates'
      }
    },
    required: ['filePath', 'locatorUpdates']
  };

  private logger: Logger;

  constructor() {
    this.logger = new Logger('UpdateLocatorsTool');
  }

  async execute(params: {
    filePath: string;
    locatorUpdates: Array<{
      oldLocator: string;
      newLocator: string;
      confidence?: number;
      reasoning?: string;
    }>;
    createBackup?: boolean;
    minConfidence?: number;
  }): Promise<any> {
    this.logger.info(`Updating locators in: ${params.filePath}`);

    try {
      if (!fs.existsSync(params.filePath)) {
        throw new Error(`File does not exist: ${params.filePath}`);
      }

      const originalContent = fs.readFileSync(params.filePath, 'utf-8');
      const minConfidence = params.minConfidence || 0.8;
      const createBackup = params.createBackup !== false;

      // Filter updates by confidence threshold
      const validUpdates = params.locatorUpdates.filter(update => 
        (update.confidence || 1.0) >= minConfidence
      );

      if (validUpdates.length === 0) {
        return {
          success: false,
          message: 'No updates meet the minimum confidence threshold',
          minConfidence,
          totalUpdates: params.locatorUpdates.length,
          timestamp: new Date().toISOString()
        };
      }

      // Create backup if requested
      if (createBackup) {
        const backupPath = `${params.filePath}.backup.${Date.now()}`;
        fs.writeFileSync(backupPath, originalContent);
        this.logger.info(`Backup created: ${backupPath}`);
      }

      // Apply updates
      let updatedContent = originalContent;
      const appliedUpdates: any[] = [];
      const failedUpdates: any[] = [];

      for (const update of validUpdates) {
        try {
          const oldLocatorEscaped = this.escapeRegExp(update.oldLocator);
          const regex = new RegExp(oldLocatorEscaped, 'g');
          
          if (updatedContent.match(regex)) {
            updatedContent = updatedContent.replace(regex, update.newLocator);
            appliedUpdates.push({
              oldLocator: update.oldLocator,
              newLocator: update.newLocator,
              confidence: update.confidence,
              reasoning: update.reasoning
            });
            
            this.logger.debug(`Updated locator: ${update.oldLocator} -> ${update.newLocator}`);
          } else {
            failedUpdates.push({
              ...update,
              reason: 'Locator not found in file'
            });
          }
        } catch (error) {
          failedUpdates.push({
            ...update,
            reason: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }

      // Write updated content
      if (appliedUpdates.length > 0) {
        fs.writeFileSync(params.filePath, updatedContent);
        this.logger.info(`Applied ${appliedUpdates.length} locator updates`);
      }

      return {
        success: true,
        filePath: params.filePath,
        appliedUpdates,
        failedUpdates,
        totalRequested: params.locatorUpdates.length,
        totalApplied: appliedUpdates.length,
        totalFailed: failedUpdates.length,
        backupCreated: createBackup,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.logger.error('Locator update failed', error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        filePath: params.filePath,
        timestamp: new Date().toISOString()
      };
    }
  }

  private escapeRegExp(string: string): string {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}