# NexusAI Test Framework - Setup Guide

## Prerequisites

- Node.js 18+
- npm or yarn
- Git

## Installation

### 1. Clone Repository
```bash
git clone <repository-url>
cd NexusAI-Test-Framework
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Install Playwright Browsers
```bash
npm run install:browsers
```

### 4. Configure Environment
```bash
cp .env.example .env
```

Edit `.env` and add your AI API keys:
```env
# Choose at least one AI provider
OPENAI_API_KEY=sk-...
CLAUDE_API_KEY=sk-ant-...
GEMINI_API_KEY=AIza...
OLLAMA_BASE_URL=http://localhost:11434

# Enable AI features
ENABLE_SELF_HEALING=true
ENABLE_AI_ANALYSIS=true
AI_CONFIDENCE_THRESHOLD=0.8
```

## Configuration

### Test Data
Edit `config/test-data.json` for test-specific data.

### Timeouts
Adjust in `.env`:
```env
TEST_TIMEOUT=60000
ACTION_TIMEOUT=30000
NAVIGATION_TIMEOUT=60000
EXPECT_TIMEOUT=15000
```

### MCP Server
```env
MCP_SERVER_PORT=3001
MCP_ENABLE_TOOLS=true
```

## Verification

### Run Demo Tests
```bash
npm test tests/integration/myntra-ai-demo.spec.ts
```

### Test AI Features
```bash
npm run ai:heal
```

### Start MCP Server
```bash
npm run mcp:server
```

## AI Provider Setup

### OpenAI
1. Get API key: https://platform.openai.com/api-keys
2. Add to `.env`: `OPENAI_API_KEY=sk-...`

### Claude
1. Get API key: https://console.anthropic.com/
2. Add to `.env`: `CLAUDE_API_KEY=sk-ant-...`

### Gemini
1. Get API key: https://makersuite.google.com/app/apikey
2. Add to `.env`: `GEMINI_API_KEY=AIza...`

### Ollama (Local)
1. Install: https://ollama.ai/
2. Run: `ollama serve`
3. Add to `.env`: `OLLAMA_BASE_URL=http://localhost:11434`

## Troubleshooting

### Tests Failing
- Increase timeouts in `.env`
- Check network connectivity
- Verify browser installation

### AI Not Working
- Verify API keys are valid
- Check API provider status
- Review logs in `logs/` directory

### MCP Server Issues
- Ensure port 3001 is available
- Check firewall settings
- Verify `MCP_ENABLE_TOOLS=true`

## Next Steps

1. Read [FRAMEWORK-OVERVIEW.md](FRAMEWORK-OVERVIEW.md)
2. Run example tests
3. Create your first test
4. Explore AI features
