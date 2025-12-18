/**
 * Logging System
 * 
 * Purpose: Structured logging with Winston for comprehensive test execution tracking
 * Features:
 * - Context-aware logging with component identification
 * - File and console output with proper formatting
 * - Specialized methods for test events, AI actions, and MCP calls
 * - Error handling with stack traces and metadata
 * 
 * Usage: const logger = new Logger('ComponentName'); logger.info('message');
 */

import winston from 'winston';
import { ConfigManager } from './ConfigManager';

const config = ConfigManager.getInstance();
const logConfig = config.getLogConfig();

const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.printf(({ timestamp, level, message, stack, ...meta }) => {
    let log = `${timestamp} [${level.toUpperCase()}]: ${message}`;
    if (stack) {
      log += `\n${stack}`;
    }
    if (Object.keys(meta).length > 0) {
      log += `\n${JSON.stringify(meta, null, 2)}`;
    }
    return log;
  })
);

const transports: winston.transport[] = [
  new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    )
  })
];

if (logConfig.toFile) {
  transports.push(
    new winston.transports.File({
      filename: `${logConfig.dir}/error.log`,
      level: 'error',
      format: logFormat
    }),
    new winston.transports.File({
      filename: `${logConfig.dir}/combined.log`,
      format: logFormat
    })
  );
}

export const logger = winston.createLogger({
  level: logConfig.level,
  format: logFormat,
  transports,
  exitOnError: false
});

export class Logger {
  private static instance: Logger;
  private context: string;

  constructor(context: string = 'App') {
    this.context = context;
  }

  static getInstance(context: string = 'App'): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger(context);
    }
    return Logger.instance;
  }

  private formatMessage(message: string): string {
    return `[${this.context}] ${message}`;
  }

  public debug(message: string, meta?: any): void {
    logger.debug(this.formatMessage(message), meta);
  }

  public info(message: string, meta?: any): void {
    logger.info(this.formatMessage(message), meta);
  }

  public warn(message: string, meta?: any): void {
    logger.warn(this.formatMessage(message), meta);
  }

  public error(message: string, error?: Error | any, meta?: any): void {
    const errorMeta = error instanceof Error 
      ? { stack: error.stack, message: error.message, ...meta }
      : { error, ...meta };
    
    logger.error(this.formatMessage(message), errorMeta);
  }

  public logTestStart(testName: string, browser: string): void {
    this.info(`Starting test: ${testName}`, { browser, event: 'test_start' });
  }

  public logTestEnd(testName: string, status: 'passed' | 'failed' | 'skipped', duration: number): void {
    this.info(`Test completed: ${testName}`, { 
      status, 
      duration: `${duration}ms`, 
      event: 'test_end' 
    });
    
    // Send to dashboard if available
    this.sendToDashboard({
      type: status === 'failed' ? 'test_failed' : 'test_end',
      timestamp: Date.now(),
      testName,
      status
    });
  }

  public logAIAction(action: string, details: any): void {
    this.info(`AI Action: ${action}`, { ...details, event: 'ai_action' });
  }

  public logLocatorHealing(originalLocator: string, newLocator: string, confidence: number): void {
    this.info('Locator healed successfully', {
      originalLocator,
      newLocator,
      confidence,
      event: 'locator_healing'
    });
    
    // Send to dashboard
    this.sendToDashboard({
      type: 'locator_healed',
      timestamp: Date.now(),
      testName: 'Locator Healing',
      fix: {
        original: originalLocator,
        fixed: newLocator,
        confidence
      }
    });
  }

  private sendToDashboard(event: any): void {
    try {
      // Try to send to dashboard if running
      const { TestMonitor } = require('../dashboard/TestMonitor');
      // This would need a global instance or singleton pattern
    } catch (error) {
      // Dashboard not running, ignore
    }
  }

  public logMCPCall(tool: string, params: any, result: any): void {
    this.info(`MCP Tool called: ${tool}`, {
      params,
      result,
      event: 'mcp_call'
    });
  }
}