import { WebSocketServer } from 'ws';
import { Logger } from '../core/Logger';

export interface TestEvent {
  type: 'test_start' | 'test_end' | 'test_failed' | 'locator_healed' | 'ai_fix_applied';
  timestamp: number;
  testName: string;
  status?: 'passed' | 'failed' | 'skipped';
  error?: string;
  fix?: {
    original: string;
    fixed: string;
    confidence: number;
  };
}

export class TestMonitor {
  private wss: WebSocketServer;
  private logger = Logger.getInstance('TestMonitor');
  private events: TestEvent[] = [];

  constructor(port: number = 3001) {
    this.wss = new WebSocketServer({ port });
    this.setupWebSocket();
    this.logger.info(`Test Monitor started on port ${port}`);
  }

  private setupWebSocket() {
    this.wss.on('connection', (ws) => {
      this.logger.info('Dashboard connected');
      
      // Send recent events to new connection
      ws.send(JSON.stringify({ type: 'history', events: this.events.slice(-50) }));
      
      ws.on('close', () => {
        this.logger.info('Dashboard disconnected');
      });
    });
  }

  addEvent(event: TestEvent) {
    this.events.push(event);
    
    // Keep only last 100 events
    if (this.events.length > 100) {
      this.events = this.events.slice(-100);
    }

    // Broadcast to all connected clients
    this.broadcast(event);
    this.logger.info(`Event: ${event.type} - ${event.testName}`);
  }

  private broadcast(event: TestEvent) {
    const message = JSON.stringify({ type: 'event', event });
    this.wss.clients.forEach(client => {
      if (client.readyState === 1) { // WebSocket.OPEN
        client.send(message);
      }
    });
  }

  getStats() {
    const total = this.events.filter(e => e.type === 'test_end').length;
    const failed = this.events.filter(e => e.type === 'test_failed').length;
    const healed = this.events.filter(e => e.type === 'locator_healed').length;
    
    return { total, failed, healed, successRate: total > 0 ? ((total - failed) / total * 100).toFixed(1) : '0' };
  }
}