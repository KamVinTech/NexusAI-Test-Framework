# NexusAI Test Framework - Project Structure

## Directory Layout

```
NexusAI-Test-Framework/
├── src/                          # Source code
│   ├── ai/                       # AI Intelligence Layer
│   │   ├── AIClient.ts           # Multi-LLM client (OpenAI, Claude, Gemini, Ollama)
│   │   ├── LocatorHealer.ts      # Self-healing locator engine
│   │   ├── AIAnalyzer.ts         # Intelligent failure analysis
│   │   └── scripts/              # AI utility scripts
│   │
│   ├── codegen/                  # Test Generation
│   │   └── CodegenRecorder.ts    # Interaction recorder with optimal locators
│   │
│   ├── core/                     # Framework Core
│   │   ├── ConfigManager.ts      # Configuration management
│   │   ├── Logger.ts             # Structured logging
│   │   ├── AIReporter.ts         # AI-powered test reporting
│   │   ├── BaseTest.ts           # Test fixtures and utilities
│   │   ├── GlobalSetup.ts        # Global test setup
│   │   └── GlobalTeardown.ts     # Global test teardown
│   │
│   ├── mcp/                      # MCP Orchestration
│   │   ├── MCPServer.ts          # WebSocket MCP server
│   │   ├── MCPToolRegistry.ts    # Tool registration
│   │   └── tools/                # 9 AI automation tools
│   │       ├── RunTestTool.ts
│   │       ├── HealLocatorTool.ts
│   │       ├── AnalyzeFailureTool.ts
│   │       ├── SummarizeLogsTool.ts
│   │       ├── UpdateLocatorsTool.ts
│   │       ├── GenerateTestTool.ts
│   │       ├── OptimizeSuiteTool.ts
│   │       ├── InspectDOMTool.ts
│   │       └── CodegenTool.ts
│   │
│   ├── pages/                    # Page Object Models
│   │   ├── BasePage.ts           # AI-enhanced base page
│   │   ├── LoginPage.ts          # Login page implementation
│   │   └── index.ts              # Page exports
│   │
│   └── utils/                    # Utilities
│       ├── DOMAnalyzer.ts        # DOM analysis and inspection
│       ├── TestDataLoader.ts     # Test data management
│       └── index.ts              # Utility exports
│
├── tests/                        # Test Suites
│   ├── e2e/                      # End-to-end tests
│   │   ├── login.spec.ts
│   │   └── error-handling.spec.ts
│   │
│   ├── integration/              # Integration tests
│   │   ├── myntra-ai-demo.spec.ts
│   │   ├── myntra-integration.spec.ts
│   │   └── gemini-ai-test.spec.ts
│   │
│   └── codegen/                  # Codegen demos
│       └── codegen-demo.spec.ts
│
├── config/                       # Test Configuration
│   └── test-data.json            # Test data and credentials
│
├── config-files/                 # Configuration Backups
│   ├── playwright.config.ts
│   ├── tsconfig.json
│   ├── .eslintrc.js
│   ├── .prettierrc
│   └── test-gemini-api.js
│
├── docs/                         # Documentation
│   ├── FRAMEWORK-OVERVIEW.md     # Complete framework documentation
│   ├── SETUP-GUIDE.md            # Installation and setup
│   ├── PROJECT-STRUCTURE.md      # This file
│   └── README.md                 # Original README
│
├── scripts/                      # Automation Scripts
│   └── codegen-record.ts         # Interactive codegen recording
│
├── recordings/                   # Codegen Recordings
│   └── *.json                    # Recorded interactions
│
├── logs/                         # Application Logs
│   ├── combined.log              # All logs
│   └── error.log                 # Error logs only
│
├── .github/                      # GitHub Configuration
│   └── workflows/
│       └── ci.yml                # CI/CD pipeline
│
├── .env                          # Environment variables (gitignored)
├── .env.example                  # Environment template
├── .gitignore                    # Git ignore rules
├── package.json                  # Dependencies and scripts
├── playwright.config.ts          # Playwright configuration
├── tsconfig.json                 # TypeScript configuration
└── README.md                     # Project README

## Generated Directories (gitignored)

```
├── node_modules/                 # Dependencies
├── test-results/                 # Test execution results
├── playwright-report/            # HTML test reports
├── ai-reports/                   # AI analysis reports
└── screenshots/                  # Failure screenshots
```

## Key Files

### Configuration
- `playwright.config.ts` - Playwright test configuration
- `tsconfig.json` - TypeScript compiler configuration
- `.env` - Environment variables and API keys
- `config/test-data.json` - Test data and credentials

### Core Framework
- `src/core/ConfigManager.ts` - Centralized configuration
- `src/core/Logger.ts` - Structured logging
- `src/core/AIReporter.ts` - AI-powered reporting

### AI Layer
- `src/ai/AIClient.ts` - Multi-LLM integration
- `src/ai/LocatorHealer.ts` - Self-healing engine
- `src/ai/AIAnalyzer.ts` - Failure analysis

### MCP Integration
- `src/mcp/MCPServer.ts` - MCP protocol server
- `src/mcp/tools/` - 9 AI automation tools

### Page Objects
- `src/pages/BasePage.ts` - Enhanced base page with AI
- `src/pages/*.ts` - Page implementations

## File Naming Conventions

- **TypeScript Files**: PascalCase (e.g., `AIClient.ts`)
- **Test Files**: kebab-case with `.spec.ts` (e.g., `login.spec.ts`)
- **Config Files**: kebab-case (e.g., `test-data.json`)
- **Documentation**: UPPERCASE with hyphens (e.g., `SETUP-GUIDE.md`)

## Import Paths

```typescript
// Core imports
import { Logger } from '../core/Logger';
import { ConfigManager } from '../core/ConfigManager';

// AI imports
import { AIClient } from '../ai/AIClient';
import { LocatorHealer } from '../ai/LocatorHealer';

// Page imports
import { BasePage } from '../pages/BasePage';
import { LoginPage } from '../pages/LoginPage';

// Utility imports
import { DOMAnalyzer } from '../utils/DOMAnalyzer';
```

## Module Organization

### Core Module
Provides foundational framework capabilities:
- Configuration management
- Logging infrastructure
- Test fixtures
- Global setup/teardown

### AI Module
Implements AI-powered features:
- Multi-LLM client
- Self-healing locators
- Failure analysis
- Test generation

### MCP Module
Handles LLM orchestration:
- WebSocket server
- Protocol implementation
- Tool registry
- 9 automation tools

### Pages Module
Contains Page Object Models:
- Base page with AI enhancements
- Page-specific implementations
- Reusable page components

### Utils Module
Provides utility functions:
- DOM analysis
- Test data loading
- Helper functions

## Clean Architecture Principles

1. **Separation of Concerns**: Each module has a single responsibility
2. **Dependency Injection**: ConfigManager singleton pattern
3. **Abstraction**: BasePage provides common functionality
4. **Modularity**: Independent, reusable components
5. **Testability**: Clear interfaces and dependencies

## Adding New Components

### New Page Object
```typescript
// src/pages/NewPage.ts
import { BasePage } from './BasePage';

export class NewPage extends BasePage {
  // Implementation
}
```

### New MCP Tool
```typescript
// src/mcp/tools/NewTool.ts
import { MCPTool } from '../MCPServer';

export class NewTool implements MCPTool {
  name = 'new_tool';
  // Implementation
}

// Register in MCPToolRegistry.ts
```

### New Test Suite
```typescript
// tests/e2e/new-feature.spec.ts
import { test, expect } from '@playwright/test';

test.describe('New Feature', () => {
  // Tests
});
```

## Best Practices

1. **Keep modules focused**: Single responsibility per file
2. **Use TypeScript types**: Strong typing throughout
3. **Document public APIs**: JSDoc comments for exported functions
4. **Follow naming conventions**: Consistent file and variable naming
5. **Organize imports**: Group by module (core, ai, pages, utils)
6. **Maintain separation**: Don't mix concerns across modules
