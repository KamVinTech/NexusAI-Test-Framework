import { Page, Request, Response } from '@playwright/test';
import { Logger } from '../core/Logger';

export interface NetworkMetrics {
  url: string;
  method: string;
  status: number;
  duration: number;
  size: number;
  type: string;
}

export interface NetworkSummary {
  totalRequests: number;
  failedRequests: number;
  totalSize: number;
  avgResponseTime: number;
  requests: NetworkMetrics[];
}

export class NetworkMonitor {
  private logger = Logger.getInstance();
  private requests: Map<string, { request: Request; startTime: number }> = new Map();
  private metrics: NetworkMetrics[] = [];

  constructor(private page: Page) {}

  async startMonitoring() {
    this.page.on('request', (request) => {
      this.requests.set(request.url(), { request, startTime: Date.now() });
      this.logger.info(`Request: ${request.method()} ${request.url()}`);
    });

    this.page.on('response', async (response) => {
      const url = response.url();
      const requestData = this.requests.get(url);
      
      if (requestData) {
        const duration = Date.now() - requestData.startTime;
        const headers = await response.allHeaders();
        const size = parseInt(headers['content-length'] || '0', 10);

        const metric: NetworkMetrics = {
          url,
          method: requestData.request.method(),
          status: response.status(),
          duration,
          size,
          type: response.request().resourceType()
        };

        this.metrics.push(metric);
        this.logger.info(`Response: ${response.status()} ${url} (${duration}ms)`);
        this.requests.delete(url);
      }
    });

    this.page.on('requestfailed', (request) => {
      this.logger.error(`Request failed: ${request.url()}`);
      this.requests.delete(request.url());
    });
  }

  getSummary(): NetworkSummary {
    const totalRequests = this.metrics.length;
    const failedRequests = this.metrics.filter(m => m.status >= 400).length;
    const totalSize = this.metrics.reduce((sum, m) => sum + m.size, 0);
    const avgResponseTime = totalRequests > 0 
      ? this.metrics.reduce((sum, m) => sum + m.duration, 0) / totalRequests 
      : 0;

    return {
      totalRequests,
      failedRequests,
      totalSize,
      avgResponseTime,
      requests: this.metrics
    };
  }

  getRequestsByType(type: string): NetworkMetrics[] {
    return this.metrics.filter(m => m.type === type);
  }

  getSlowRequests(threshold: number = 1000): NetworkMetrics[] {
    return this.metrics.filter(m => m.duration > threshold);
  }

  reset() {
    this.metrics = [];
    this.requests.clear();
  }
}
