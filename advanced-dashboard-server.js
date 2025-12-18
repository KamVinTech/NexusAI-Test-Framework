const express = require('express');
const { WebSocketServer } = require('ws');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const app = express();
const wss = new WebSocketServer({ port: 3001 });
const events = [];
let testProcess = null;

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'realtime-dashboard.html'));
});

wss.on('connection', (ws) => {
  console.log('🔌 Advanced Dashboard connected');
  ws.send(JSON.stringify({ type: 'history', events }));
  
  ws.on('message', (message) => {
    const data = JSON.parse(message);
    handleDashboardAction(data.action, ws);
  });
});

function broadcastEvent(event) {
  events.push(event);
  wss.clients.forEach(client => {
    if (client.readyState === 1) {
      client.send(JSON.stringify({ type: 'event', event }));
    }
  });
}

function handleDashboardAction(action, ws) {
  switch(action) {
    case 'start_tests':
      startTestExecution();
      break;
    case 'stop_tests':
      stopTestExecution();
      break;
    case 'heal_tests':
      runAIHealing();
      break;
    case 'get_test_suites':
      sendTestSuites(ws);
      break;
  }
}

function startTestExecution() {
  if (testProcess) return;
  
  console.log('🚀 Starting test execution from dashboard...');
  
  // Simulate comprehensive test execution
  const testScenarios = [
    { name: 'User Authentication Flow', duration: 3000, shouldFail: false },
    { name: 'Shopping Cart Functionality', duration: 4000, shouldFail: true, healable: true },
    { name: 'Payment Gateway Integration', duration: 5000, shouldFail: false },
    { name: 'Product Search & Filter', duration: 2000, shouldFail: true, healable: true },
    { name: 'User Profile Management', duration: 3500, shouldFail: false },
    { name: 'Navigation Menu Tests', duration: 2500, shouldFail: true, healable: false },
    { name: 'Form Validation Tests', duration: 4500, shouldFail: false },
    { name: 'Mobile Responsive Tests', duration: 6000, shouldFail: true, healable: true }
  ];
  
  let currentTest = 0;
  
  function runNextTest() {
    if (currentTest >= testScenarios.length) {
      console.log('✅ All tests completed');
      testProcess = null;
      return;
    }
    
    const test = testScenarios[currentTest];
    currentTest++;
    
    // Start test
    broadcastEvent({
      type: 'test_start',
      timestamp: Date.now(),
      testName: test.name
    });
    
    setTimeout(() => {
      if (test.shouldFail) {
        // Test fails
        const errors = [
          'Element not found: #submit-button',
          'Timeout waiting for element: .loading-spinner',
          'Network request failed: API timeout',
          'Element not clickable: .dropdown-menu',
          'Assertion failed: Expected text not found'
        ];
        
        broadcastEvent({
          type: 'test_failed',
          timestamp: Date.now(),
          testName: test.name,
          error: errors[Math.floor(Math.random() * errors.length)]
        });
        
        if (test.healable) {
          // AI healing after 2 seconds
          setTimeout(() => {
            const healingPairs = [
              { original: '#submit-button', fixed: 'button[data-testid="submit"]' },
              { original: '.loading-spinner', fixed: '[aria-label="Loading"]' },
              { original: '.dropdown-menu', fixed: '[role="menu"]' },
              { original: '#search-input', fixed: 'input[placeholder="Search"]' }
            ];
            
            const healing = healingPairs[Math.floor(Math.random() * healingPairs.length)];
            
            broadcastEvent({
              type: 'locator_healed',
              timestamp: Date.now(),
              testName: test.name,
              fix: {
                original: healing.original,
                fixed: healing.fixed,
                confidence: Math.floor(Math.random() * 20) + 80 // 80-99%
              }
            });
            
            // Test passes after healing
            setTimeout(() => {
              broadcastEvent({
                type: 'test_end',
                timestamp: Date.now(),
                testName: test.name,
                status: 'passed'
              });
              
              setTimeout(runNextTest, 1000);
            }, 1500);
          }, 2000);
        } else {
          // Test remains failed
          setTimeout(() => {
            broadcastEvent({
              type: 'test_end',
              timestamp: Date.now(),
              testName: test.name,
              status: 'failed'
            });
            
            setTimeout(runNextTest, 1000);
          }, 1000);
        }
      } else {
        // Test passes
        setTimeout(() => {
          broadcastEvent({
            type: 'test_end',
            timestamp: Date.now(),
            testName: test.name,
            status: 'passed'
          });
          
          setTimeout(runNextTest, 1000);
        }, test.duration * 0.8);
      }
    }, test.duration * 0.2);
  }
  
  testProcess = { running: true };
  runNextTest();
}

function stopTestExecution() {
  if (testProcess) {
    console.log('⏹️ Stopping test execution...');
    testProcess = null;
    
    broadcastEvent({
      type: 'execution_stopped',
      timestamp: Date.now(),
      testName: 'Test Execution',
      message: 'Test execution stopped by user'
    });
  }
}

function runAIHealing() {
  console.log('🔧 Running AI healing process...');
  
  const healingActions = [
    'Analyzing failed test patterns...',
    'Scanning DOM for alternative locators...',
    'Applying machine learning models...',
    'Validating healed locators...',
    'Updating test configurations...'
  ];
  
  healingActions.forEach((action, index) => {
    setTimeout(() => {
      broadcastEvent({
        type: 'ai_healing_progress',
        timestamp: Date.now(),
        testName: 'AI Healing Process',
        message: action,
        progress: ((index + 1) / healingActions.length) * 100
      });
    }, index * 1000);
  });
  
  setTimeout(() => {
    broadcastEvent({
      type: 'ai_healing_complete',
      timestamp: Date.now(),
      testName: 'AI Healing Process',
      message: 'AI healing completed successfully',
      healedCount: Math.floor(Math.random() * 5) + 3
    });
  }, healingActions.length * 1000);
}

function sendTestSuites(ws) {
  const testSuites = [];
  const testsDir = path.join(__dirname, 'tests');
  
  try {
    function scanDirectory(dir, relativePath = '') {
      const items = fs.readdirSync(dir);
      
      items.forEach(item => {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);
        
        if (stat.isDirectory()) {
          scanDirectory(fullPath, path.join(relativePath, item));
        } else if (item.endsWith('.spec.ts') || item.endsWith('.test.ts')) {
          const content = fs.readFileSync(fullPath, 'utf8');
          const tests = extractTestNames(content);
          
          testSuites.push({
            name: path.basename(item, path.extname(item)),
            path: path.join(relativePath, item),
            tests: tests,
            type: relativePath.split(path.sep)[0] || 'root'
          });
        }
      });
    }
    
    if (fs.existsSync(testsDir)) {
      scanDirectory(testsDir);
    }
    
    ws.send(JSON.stringify({ type: 'test_suites', suites: testSuites }));
    console.log(`📋 Sent ${testSuites.length} test suites to dashboard`);
    
  } catch (error) {
    console.error('Error scanning test suites:', error);
    ws.send(JSON.stringify({ type: 'test_suites', suites: [] }));
  }
}

function extractTestNames(content) {
  const tests = [];
  const testRegex = /test\(['"](.*?)['"],/g;
  const describeRegex = /test\.describe\(['"](.*?)['"],/g;
  
  let match;
  
  // Extract describe blocks
  while ((match = describeRegex.exec(content)) !== null) {
    tests.push(`📁 ${match[1]}`);
  }
  
  // Extract individual tests
  while ((match = testRegex.exec(content)) !== null) {
    tests.push(`🧪 ${match[1]}`);
  }
  
  return tests.length > 0 ? tests : ['No tests found'];
}

app.listen(3000, () => {
  console.log('📊 Advanced Dashboard: http://localhost:3000');
  console.log('🔌 WebSocket Server: ws://localhost:3001');
  console.log('🎛️  Dashboard controls: Run/Stop tests, AI Healing');
});