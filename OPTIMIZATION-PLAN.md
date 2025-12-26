# 🚀 NexusAI Framework Optimization Plan

## 📁 **Files to Remove (Unused/Duplicate)**

### **Duplicate Configuration Files**
- `config-files/` (entire directory - duplicates root configs)
- `scripts/dashboard.js` (replaced by advanced-dashboard-server.js)
- `live-dashboard.js` (replaced by realtime-dashboard.html)
- `src/dashboard/dashboard.html` (duplicate of realtime-dashboard.html)

### **Unused Test Results & Reports**
- `test-results/` (generated files - should be in .gitignore)
- `playwright-report/` (generated files - should be in .gitignore)
- `ai-reports/` (generated files - should be in .gitignore)
- `logs/` (generated files - should be in .gitignore)

### **Redundant Scripts**
- `scripts/start-dashboard.ts` (functionality moved to package.json)
- `start-vnc.sh` (Docker compose handles this)

## 📂 **Optimized Directory Structure**

```
NexusAI-Test-Framework/
├── src/
│   ├── core/           # Essential framework core
│   ├── ai/             # AI healing & analysis
│   ├── pages/          # Page Object Models
│   ├── utils/          # Utilities (consolidated)
│   ├── mcp/            # MCP orchestration
│   └── dashboard/      # Real-time dashboard
├── tests/
│   ├── e2e/           # End-to-end tests
│   ├── api/           # API tests
│   ├── unit/          # Unit tests
│   └── integration/   # Integration tests
├── config/            # Test data & configs
├── docs/              # Documentation
├── .github/           # CI/CD workflows
└── [root configs]     # Essential configs only
```

## 🔧 **Core Files to Keep**

### **Essential Source Files**
- `src/core/` - Framework foundation
- `src/ai/LocatorHealer.ts` - Self-healing locators
- `src/ai/AIClient.ts` - AI integration
- `src/pages/BasePage.ts` - Page object base
- `src/utils/` - Essential utilities only
- `src/mcp/MCPServer.ts` - MCP orchestration
- `src/dashboard/CodeReviewServer.ts` - Code review

### **Essential Configuration**
- `package.json` - Dependencies & scripts
- `playwright.config.ts` - Playwright config
- `tsconfig.json` - TypeScript config
- `vitest.config.ts` - Unit testing
- `.env.example` - Environment template

### **Essential Tests**
- `tests/e2e/login.spec.ts` - Core E2E test
- `tests/api/rest-api-advanced.spec.ts` - API testing
- `tests/unit/` - Unit tests for core components

## ⚡ **Optimization Actions**

1. **Remove duplicate files**
2. **Consolidate utilities**
3. **Update .gitignore for generated files**
4. **Streamline package.json scripts**
5. **Optimize imports and dependencies**

## 📊 **Expected Benefits**

- **50% reduction** in file count
- **Cleaner structure** for better maintainability
- **Faster builds** with fewer files to process
- **Reduced complexity** for new developers
- **Better performance** with optimized imports