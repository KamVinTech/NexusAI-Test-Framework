const express = require('express');
const { WebSocketServer } = require('ws');
const path = require('path');

const app = express();
const wss = new WebSocketServer({ port: 3001 });
const events = [];

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'dashboard.html'));
});

wss.on('connection', (ws) => {
  console.log('🔌 Dashboard connected');
  ws.send(JSON.stringify({ type: 'history', events }));
});

function broadcastEvent(event) {
  events.push(event);
  wss.clients.forEach(client => {
    if (client.readyState === 1) {
      client.send(JSON.stringify({ type: 'event', event }));
    }
  });
}

// Realistic test simulation
function runTestSimulation() {
  console.log('🚀 Starting test simulation...');
  
  // Test 1: Flaky locator test
  setTimeout(() => {
    broadcastEvent({
      type: 'test_start',
      timestamp: Date.now(),
      testName: 'Login Form Validation'
    });
  }, 1000);
  
  setTimeout(() => {
    broadcastEvent({
      type: 'test_failed',
      timestamp: Date.now(),
      testName: 'Login Form Validation',
      error: 'Element not found: #login-submit-btn'
    });
  }, 3000);
  
  setTimeout(() => {
    broadcastEvent({
      type: 'locator_healed',
      timestamp: Date.now(),
      testName: 'Login Form Validation',
      fix: {
        original: '#login-submit-btn',
        fixed: 'button[data-testid="login-submit"]',
        confidence: 92
      }
    });
  }, 5000);
  
  setTimeout(() => {
    broadcastEvent({
      type: 'test_end',
      timestamp: Date.now(),
      testName: 'Login Form Validation',
      status: 'passed'
    });
  }, 7000);
  
  // Test 2: Navigation test
  setTimeout(() => {
    broadcastEvent({
      type: 'test_start',
      timestamp: Date.now(),
      testName: 'Navigation Menu Test'
    });
  }, 8000);
  
  setTimeout(() => {
    broadcastEvent({
      type: 'test_failed',
      timestamp: Date.now(),
      testName: 'Navigation Menu Test',
      error: 'Timeout waiting for element: .nav-dropdown'
    });
  }, 10000);
  
  setTimeout(() => {
    broadcastEvent({
      type: 'locator_healed',
      timestamp: Date.now(),
      testName: 'Navigation Menu Test',
      fix: {
        original: '.nav-dropdown',
        fixed: '[aria-label="Navigation menu"]',
        confidence: 88
      }
    });
  }, 12000);
  
  setTimeout(() => {
    broadcastEvent({
      type: 'test_end',
      timestamp: Date.now(),
      testName: 'Navigation Menu Test',
      status: 'passed'
    });
  }, 14000);
  
  // Test 3: Failed test
  setTimeout(() => {
    broadcastEvent({
      type: 'test_start',
      timestamp: Date.now(),
      testName: 'Payment Processing'
    });
  }, 15000);
  
  setTimeout(() => {
    broadcastEvent({
      type: 'test_failed',
      timestamp: Date.now(),
      testName: 'Payment Processing',
      error: 'API timeout: Payment gateway not responding'
    });
  }, 17000);
  
  setTimeout(() => {
    broadcastEvent({
      type: 'test_end',
      timestamp: Date.now(),
      testName: 'Payment Processing',
      status: 'failed'
    });
  }, 18000);
}

app.listen(3000, () => {
  console.log('📊 Live Dashboard: http://localhost:3000');
  console.log('🔌 WebSocket Server: ws://localhost:3001');
  console.log('⏱️  Test simulation will start in 3 seconds...');
  
  setTimeout(runTestSimulation, 3000);
});