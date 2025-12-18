const { DashboardServer } = require('../src/dashboard/DashboardServer');

try {
  const dashboard = new DashboardServer(3000);
  console.log('Dashboard started successfully!');
} catch (error) {
  console.error('Failed to start dashboard:', error);
}