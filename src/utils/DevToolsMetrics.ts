import { Page, CDPSession } from '@playwright/test';
import { Logger } from '../core/Logger';

export interface DevToolsMetrics {
  timestamp: number;
  documents: number;
  frames: number;
  jsEventListeners: number;
  nodes: number;
  layoutCount: number;
  recalcStyleCount: number;
  layoutDuration: number;
  recalcStyleDuration: number;
  scriptDuration: number;
  taskDuration: number;
  jsHeapUsedSize: number;
  jsHeapTotalSize: number;
}

export class DevToolsMetricsCollector {
  private logger = Logger.getInstance();
  private cdpSession: CDPSession | null = null;

  constructor(private page: Page) {}

  async startCollecting() {
    this.cdpSession = await this.page.context().newCDPSession(this.page);
    await this.cdpSession.send('Performance.enable');
    this.logger.info('DevTools metrics collection started');
  }

  async getMetrics(): Promise<DevToolsMetrics> {
    if (!this.cdpSession) {
      throw new Error('CDP session not initialized. Call startCollecting() first.');
    }

    const metrics = await this.cdpSession.send('Performance.getMetrics');
    const metricsMap = new Map(metrics.metrics.map(m => [m.name, m.value]));

    return {
      timestamp: Date.now(),
      documents: metricsMap.get('Documents') || 0,
      frames: metricsMap.get('Frames') || 0,
      jsEventListeners: metricsMap.get('JSEventListeners') || 0,
      nodes: metricsMap.get('Nodes') || 0,
      layoutCount: metricsMap.get('LayoutCount') || 0,
      recalcStyleCount: metricsMap.get('RecalcStyleCount') || 0,
      layoutDuration: metricsMap.get('LayoutDuration') || 0,
      recalcStyleDuration: metricsMap.get('RecalcStyleDuration') || 0,
      scriptDuration: metricsMap.get('ScriptDuration') || 0,
      taskDuration: metricsMap.get('TaskDuration') || 0,
      jsHeapUsedSize: metricsMap.get('JSHeapUsedSize') || 0,
      jsHeapTotalSize: metricsMap.get('JSHeapTotalSize') || 0
    };
  }

  async stopCollecting() {
    if (this.cdpSession) {
      await this.cdpSession.send('Performance.disable');
      await this.cdpSession.detach();
      this.logger.info('DevTools metrics collection stopped');
    }
  }
}
