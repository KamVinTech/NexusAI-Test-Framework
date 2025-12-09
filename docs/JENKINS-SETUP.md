# Jenkins CI/CD Setup Guide

## Prerequisites

- Jenkins server with Node.js plugin installed
- Git plugin
- HTML Publisher plugin
- JUnit plugin
- Email Extension plugin (for email notifications)

## Quick Setup

### 1. Install Required Jenkins Plugins

```bash
- NodeJS Plugin
- Git Plugin
- HTML Publisher Plugin
- JUnit Plugin
- Pipeline Plugin
```

### 2. Configure Jenkins Job

1. Create new **Pipeline** job
2. Configure **Source Code Management**:
   - Repository URL: `<your-git-repo>`
   - Credentials: Add Git credentials
   - Branch: `*/main` or `*/master`

3. **Build Triggers**:
   - Poll SCM: `H/5 * * * *` (every 5 minutes)
   - Or GitHub webhook for instant triggers

4. **Pipeline**:
   - Definition: `Pipeline script from SCM`
   - SCM: Git
   - Script Path: `Jenkinsfile`

### 3. Environment Variables

Add to Jenkins credentials or job configuration:

```bash
OPENAI_API_KEY=<your-key>
ANTHROPIC_API_KEY=<your-key>
GEMINI_API_KEY=<your-key>
TEAM_EMAIL=team@example.com
```

### 4. Configure Email Notifications

1. Go to **Manage Jenkins** → **Configure System**
2. Find **Extended E-mail Notification** section
3. Configure SMTP server:
   - SMTP server: `smtp.gmail.com` (or your SMTP server)
   - SMTP port: `587`
   - Use SSL/TLS: ✓
   - Credentials: Add email credentials
4. Set default recipients in Jenkinsfile `TEAM_EMAIL` variable

### 5. Node.js Configuration

1. Go to **Manage Jenkins** → **Global Tool Configuration**
2. Add NodeJS installation:
   - Name: `Node 18`
   - Version: `18.x`
   - Install automatically: ✓

## Pipeline Stages

1. **Checkout** - Clone repository
2. **Install Dependencies** - `npm ci`
3. **Install Browsers** - Playwright browsers
4. **Lint & Type Check** - Code quality
5. **Unit Tests** - Vitest unit tests
6. **E2E Tests** - Playwright E2E tests
7. **Generate Report** - Publish HTML reports

## Artifacts

- Test results: `test-results/`
- HTML reports: `playwright-report/`
- AI reports: `ai-reports/`
- JUnit XML: `test-results/junit.xml`

## Email Notifications

The pipeline automatically sends detailed email reports after each build with:

- Build status and duration
- Test execution summary (total, passed, failed, skipped)
- Success rate percentage
- Direct links to reports and artifacts
- Attached console log and JUnit XML

**Configure recipient**: Update `TEAM_EMAIL` in Jenkinsfile environment section.

**Email includes**:
- HTML formatted execution details
- Test results breakdown
- Links to HTML report, JUnit report, and artifacts
- Build console output attachment

## Docker Support (Optional)

Use Docker agent for isolated builds:

```groovy
agent {
    docker {
        image 'mcr.microsoft.com/playwright:v1.40.0-focal'
        args '-u root'
    }
}
```

## Parallel Execution

Run tests in parallel:

```groovy
stage('Run Tests') {
    parallel {
        stage('Chrome') {
            steps {
                sh 'npm test -- --project=chromium'
            }
        }
        stage('Firefox') {
            steps {
                sh 'npm test -- --project=firefox'
            }
        }
        stage('WebKit') {
            steps {
                sh 'npm test -- --project=webkit'
            }
        }
    }
}
```

## Troubleshooting

**Issue**: Browsers not installing
- Solution: Add `--with-deps` flag to playwright install

**Issue**: Permission denied
- Solution: Run Jenkins with proper user permissions

**Issue**: Tests timing out
- Solution: Increase timeout in `playwright.config.ts`

## Best Practices

- Use `npm ci` instead of `npm install` for consistent builds
- Cache `node_modules` for faster builds
- Run tests in headless mode
- Archive test artifacts
- Set up proper notifications
- Use environment-specific configurations

---

**Jenkins Pipeline Ready for NexusAI Test Framework**
