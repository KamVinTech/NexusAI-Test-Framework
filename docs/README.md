# AI-Driven Web Automation Framework

A comprehensive, enterprise-grade automation framework built with Playwright + TypeScript, featuring AI-powered self-healing locators, intelligent failure analysis, and MCP (Model Context Protocol) orchestration.

## 🚀 Features

### Core Automation
- **Playwright + TypeScript**: Modern, reliable web automation
- **Page Object Model**: Maintainable and scalable test architecture
- **Cross-browser Support**: Chromium, Firefox, WebKit
- **Parallel Execution**: Fast test execution with sharding support
- **Comprehensive Reporting**: HTML, JSON, JUnit reports with AI insights

### AI Intelligence Layer
- **Self-Healing Locators**: Automatically fix broken selectors using AI
- **Intelligent Failure Analysis**: AI-powered root cause analysis
- **Bug Detection & Auto-Fix**: Automated code suggestions and fixes
- **Performance Optimization**: AI-driven test suite optimization
- **Dynamic Test Generation**: Generate tests from requirements

### MCP Orchestration
- **MCP Server**: Full Model Context Protocol implementation
- **AI Tools Integration**: 8 specialized tools for test automation
- **External LLM Support**: OpenAI, Claude, Gemini, Ollama
- **Real-time Orchestration**: Live AI assistance during test execution

### Enterprise Features
- **Multi-Environment Support**: Dev, Staging, Production configs
- **Secure Configuration**: Environment-based secrets management
- **CI/CD Integration**: GitHub Actions with AI analysis
- **Comprehensive Logging**: Structured logging with AI insights
- **Error Recovery**: Robust error handling and recovery mechanisms

## 📋 Prerequisites

- Node.js 18+ 
- npm or yarn
- Git

## 🛠️ Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd AI-Automation-Framework
```

2. **Install dependencies**
```bash
npm install
```

3. **Install Playwright browsers**
```bash
npm run install:browsers
```

4. **Setup environment**
```bash
cp .env.example .env
# Edit .env with your configuration
```

## ⚙️ Configuration

### Environment Variables

Create a `.env` file with the following configuration:

```env
# Environment
NODE_ENV=development
BASE_URL=https://example.com
HEADLESS=true

# AI Configuration
OPENAI_API_KEY=your_openai_api_key
CLAUDE_API_KEY=your_claude_api_key
GEMINI_API_KEY=your_gemini_api_key
OLLAMA_BASE_URL=http://localhost:11434

# AI Features
ENABLE_SELF_HEALING=true
ENABLE_AI_ANALYSIS=true
ENABLE_AUTO_FIX=true
AI_CONFIDENCE_THRESHOLD=0.8

# MCP Configuration
MCP_SERVER_PORT=3001
MCP_ENABLE_TOOLS=true
```

### Test Data Configuration

Edit `config/test-data.json` to configure:
- User credentials
- Test data sets
- Environment URLs
- Locator mappings

## 🏃‍♂️ Running Tests

### Basic Test Execution
```bash
# Run all tests
npm test

# Run tests in headed mode
npm run test:headed

# Run tests with UI mode
npm run test:ui

# Run specific browser
npm test -- --project=chromium

# Run with parallel execution
npm run test:parallel
```

### AI-Enhanced Execution
```bash
# Run with self-healing enabled
ENABLE_SELF_HEALING=true npm test

# Run with AI analysis
ENABLE_AI_ANALYSIS=true npm test

# Heal broken locators
npm run ai:heal
```

### MCP Server
```bash
# Start MCP server
npm run mcp:server

# The server will be available on port 3001
# Connect external LLMs to ws://localhost:3001
```

## 🧠 AI Features

### Self-Healing Locators

The framework automatically detects and fixes broken locators:

```typescript
// In your page object
await this.click('#login-button', 'Login submit button');
// If #login-button fails, AI will:
// 1. Analyze the DOM
// 2. Generate alternative selectors
// 3. Test and validate new locators
// 4. Update the page object file
```

### Failure Analysis

AI analyzes test failures and provides insights:

```typescript
// Automatic failure analysis in reports
{
  "summary": "Login test failed due to locator issue",
  "rootCause": "Element selector changed from #login to #login-btn",
  "category": "locator",
  "confidence": 0.95,
  "suggestions": [
    "Update locator to #login-btn",
    "Add data-testid attribute for stability"
  ]
}
```

### MCP Tools

Available AI tools via MCP:

1. **run_test** - Execute specific tests
2. **heal_locator** - Fix broken selectors
3. **analyze_failure** - Analyze test failures
4. **summarize_logs** - Generate log insights
5. **update_locators** - Update page objects
6. **generate_test** - Create new tests
7. **optimize_suite** - Improve test performance
8. **inspect_dom** - Analyze page structure

## 📁 Project Structure

```
AI-Automation-Framework/
├── src/
│   ├── core/                 # Core framework components
│   │   ├── ConfigManager.ts  # Configuration management
│   │   ├── Logger.ts         # Logging utilities
│   │   └── AIReporter.ts     # AI-powered reporting
│   ├── ai/                   # AI intelligence layer
│   │   ├── AIClient.ts       # Multi-LLM client
│   │   ├── LocatorHealer.ts  # Self-healing locators
│   │   └── AIAnalyzer.ts     # Failure analysis
│   ├── mcp/                  # MCP server and tools
│   │   ├── MCPServer.ts      # MCP protocol server
│   │   └── tools/            # AI automation tools
│   ├── pages/                # Page object models
│   │   ├── BasePage.ts       # Base page with AI features
│   │   └── LoginPage.ts      # Example page object
│   └── utils/                # Utility functions
│       ├── DOMAnalyzer.ts    # DOM analysis utilities
│       └── TestDataLoader.ts # Test data management
├── tests/
│   └── e2e/                  # End-to-end tests
│       ├── login.spec.ts     # Login functionality tests
│       ├── dashboard.spec.ts # Dashboard tests
│       └── error-handling.spec.ts # Error handling tests
├── config/
│   └── test-data.json        # Test data configuration
├── .github/
│   └── workflows/
│       └── ci.yml            # CI/CD pipeline
└── playwright.config.ts      # Playwright configuration
```

## 🔧 Writing Tests

### Basic Test Structure

```typescript
import { test, expect } from '@playwright/test';
import { LoginPage } from '../src/pages/LoginPage';

test('should login successfully', async ({ page }) => {
  const loginPage = new LoginPage(page);
  
  await loginPage.navigateToLogin();
  await loginPage.login('user@example.com', 'password');
  
  expect(await loginPage.isLoginSuccessful()).toBe(true);
});
```

### AI-Enhanced Page Objects

```typescript
export class LoginPage extends BasePage {
  private readonly loginButton = '#login-button';
  
  async login(email: string, password: string): Promise<void> {
    // Self-healing locators with descriptions
    await this.fill('#email', email, 'Email input field');
    await this.fill('#password', password, 'Password input field');
    await this.click(this.loginButton, 'Login submit button');
  }
}
```

## 📊 Reporting

### AI-Powered Reports

The framework generates comprehensive reports with AI insights:

- **Test Execution Reports**: Standard Playwright HTML reports
- **AI Analysis Reports**: Failure analysis and recommendations
- **Performance Reports**: Optimization suggestions
- **Locator Health Reports**: Self-healing statistics

### Accessing Reports

```bash
# View test reports
npm run report

# Reports are generated in:
# - playwright-report/ (standard reports)
# - ai-reports/ (AI analysis)
# - reports/ (custom reports)
```

## 🚀 CI/CD Integration

### GitHub Actions

The framework includes a comprehensive CI/CD pipeline:

```yaml
# Runs on push, PR, and scheduled
- Multi-browser testing
- AI analysis integration
- Security scanning
- Performance testing
- Automated reporting
- Slack notifications
```

### Environment Setup

Set the following secrets in your repository:

```
OPENAI_API_KEY=your_openai_key
CLAUDE_API_KEY=your_claude_key
SLACK_WEBHOOK_URL=your_slack_webhook
```

## 🔍 Debugging

### Debug Mode
```bash
# Run tests in debug mode
npm run test:debug

# Enable verbose logging
LOG_LEVEL=debug npm test
```

### AI Debugging
```bash
# Test locator healing
npm run ai:heal -- --url="https://example.com" --locator="#broken-selector"

# Analyze specific failure
npm run ai:analyze -- --test="login.spec.ts"
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new features
5. Run the test suite
6. Submit a pull request

### Development Guidelines

- Follow TypeScript best practices
- Add JSDoc comments for public methods
- Include unit tests for utilities
- Update documentation for new features
- Ensure AI features are properly tested

## 📚 Advanced Usage

### Custom AI Providers

```typescript
// Add custom LLM provider
class CustomProvider implements AIProvider {
  async generateResponse(prompt: string): Promise<string> {
    // Your custom implementation
  }
}

// Register in AIClient
aiClient.registerProvider('custom', new CustomProvider());
```

### Custom MCP Tools

```typescript
// Create custom MCP tool
export class CustomTool implements MCPTool {
  name = 'custom_tool';
  description = 'Custom automation tool';
  
  async execute(params: any): Promise<any> {
    // Your tool implementation
  }
}

// Register in MCPToolRegistry
toolRegistry.registerTool(new CustomTool());
```

### Advanced Configuration

```typescript
// Custom configuration
const config = ConfigManager.getInstance();
config.setCustomConfig({
  aiProvider: 'custom',
  healingStrategies: ['css', 'xpath', 'ai'],
  confidenceThreshold: 0.9
});
```

## 🐛 Troubleshooting

### Common Issues

1. **Locator Healing Not Working**
   - Check AI API keys are configured
   - Verify ENABLE_SELF_HEALING=true
   - Check confidence threshold settings

2. **MCP Server Connection Issues**
   - Ensure port 3001 is available
   - Check firewall settings
   - Verify MCP_ENABLE_TOOLS=true

3. **Test Failures in CI**
   - Check browser compatibility
   - Verify environment variables
   - Review timeout settings

### Getting Help

- Check the [Issues](../../issues) page
- Review the [Discussions](../../discussions) section
- Contact the development team

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Playwright team for the excellent testing framework
- OpenAI, Anthropic, and Google for AI capabilities
- The open-source community for inspiration and contributions

---

**Built with ❤️ for the automation community**