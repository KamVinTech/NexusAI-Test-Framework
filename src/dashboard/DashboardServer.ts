const express = require('express');
const path = require('path');
const { TestMonitor } = require('./TestMonitor');

export class DashboardServer {
  private app = express();
  private monitor: TestMonitor;

  constructor(port: number = 3000) {
    this.monitor = new TestMonitor(3001);
    this.setupRoutes();
    this.app.listen(port, () => {
      console.log(`📊 Dashboard: http://localhost:${port}`);
      console.log(`🔌 WebSocket: ws://localhost:3001`);
    });
  }

  private setupRoutes() {
    this.app.get('/', (req, res) => {
      res.sendFile(path.join(__dirname, 'dashboard.html'));
    });

    this.app.get('/api/stats', (req, res) => {
      res.json(this.monitor.getStats());
    });
  }

  getMonitor(): TestMonitor {
    return this.monitor;
  }
}