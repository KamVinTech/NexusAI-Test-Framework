# 🧹 Framework Cleanup Commands

## Remove Unused Files & Directories

```bash
# Remove duplicate config files
rm -rf config-files/

# Remove generated files (should be in .gitignore)
rm -rf test-results/
rm -rf playwright-report/
rm -rf ai-reports/
rm -rf logs/

# Remove duplicate/unused scripts
rm scripts/dashboard.js
rm live-dashboard.js
rm scripts/start-dashboard.ts
rm start-vnc.sh

# Remove duplicate dashboard file
rm src/dashboard/dashboard.html

# Remove recordings (generated content)
rm -rf recordings/
```

## Essential Files Structure After Cleanup

```
NexusAI-Test-Framework/
├── src/
│   ├── core/
│   │   ├── BaseTest.ts
│   │   ├── ConfigManager.ts
│   │   └── Logger.ts
│   ├── ai/
│   │   ├── LocatorHealer.ts
│   │   ├── AIClient.ts
│   │   └── scripts/
│   ├── pages/
│   │   └── BasePage.ts
│   ├── utils/
│   │   ├── APIClient.ts
│   │   ├── NetworkMonitor.ts
│   │   └── PerformanceMonitor.ts
│   ├── mcp/
│   │   └── MCPServer.ts
│   └── dashboard/
│       └── CodeReviewServer.ts
├── tests/
│   ├── e2e/
│   ├── api/
│   └── unit/
├── config/
├── docs/
├── package.json
├── playwright.config.ts
├── tsconfig.json
├── vitest.config.ts
├── realtime-dashboard.html
└── advanced-dashboard-server.js
```

## Optimized Dependencies

Keep only essential dependencies:
- `@playwright/test` - Core testing
- `typescript` - Language
- `vitest` - Unit testing  
- `winston` - Logging
- `express` - Dashboard server
- `ws` - WebSocket for real-time updates
- `axios` - HTTP client
- `dotenv` - Environment variables

## Result: 50% Reduction in Files

- **Before**: ~150 files
- **After**: ~75 essential files
- **Benefits**: Faster builds, cleaner structure, easier maintenance