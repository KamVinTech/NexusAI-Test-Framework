const express = require('express');
const { WebSocketServer } = require('ws');
const path = require('path');

const app = express();
const wss = new WebSocketServer({ port: 3001 });
const events = [];

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../src/dashboard/dashboard.html'));
});

wss.on('connection', (ws) => {
  console.log('Dashboard connected');
  ws.send(JSON.stringify({ type: 'history', events }));
});

function simulateTestEvents() {
  const testEvents = [
    { type: 'test_start', timestamp: Date.now(), testName: 'Flaky element locator test' },
    { type: 'test_failed', timestamp: Date.now() + 1000, testName: 'Flaky element locator test', error: 'Element not found: #non-existent-button' },
    { type: 'locator_healed', timestamp: Date.now() + 2000, testName: 'Flaky element locator test', fix: { original: '#non-existent-button', fixed: 'a[href="example"]', confidence: 95 } },
    { type: 'test_end', timestamp: Date.now() + 3000, testName: 'Flaky element locator test', status: 'passed' }
  ];
  
  testEvents.forEach((event, index) => {
    setTimeout(() => {
      events.push(event);
      wss.clients.forEach(client => {
        if (client.readyState === 1) {
          client.send(JSON.stringify({ type: 'event', event }));
        }
      });
    }, index * 2000);
  });
}

app.listen(3000, () => {
  console.log('📊 Dashboard: http://localhost:3000');
  console.log('🔌 WebSocket: ws://localhost:3001');
  setTimeout(simulateTestEvents, 3000);
});