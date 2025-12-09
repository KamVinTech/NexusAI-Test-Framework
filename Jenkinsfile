pipeline {
    agent any
    
    environment {
        NODE_VERSION = '18'
        PLAYWRIGHT_BROWSERS_PATH = "${WORKSPACE}/.playwright"
        TEAM_EMAIL = 'team@example.com' // Update with your team email
    }
    
    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }
        
        stage('Install Dependencies') {
            steps {
                sh 'npm ci'
            }
        }
        
        stage('Install Browsers') {
            steps {
                sh 'npx playwright install --with-deps'
            }
        }
        
        stage('Lint & Type Check') {
            steps {
                sh 'npm run lint'
                sh 'npm run type-check'
            }
        }
        
        stage('Unit Tests') {
            steps {
                sh 'npm run test:unit'
            }
        }
        
        stage('E2E Tests') {
            steps {
                sh 'npm test'
            }
        }
        
        stage('Generate Report') {
            steps {
                publishHTML([
                    allowMissing: false,
                    alwaysLinkToLastBuild: true,
                    keepAll: true,
                    reportDir: 'playwright-report',
                    reportFiles: 'index.html',
                    reportName: 'Playwright Test Report'
                ])
            }
        }
    }
    
    post {
        always {
            junit 'test-results/junit.xml'
            archiveArtifacts artifacts: 'test-results/**, playwright-report/**, ai-reports/**', allowEmptyArchive: true
            
            script {
                def testResults = junit 'test-results/junit.xml'
                def totalTests = testResults.totalCount
                def passedTests = totalTests - testResults.failCount - testResults.skipCount
                def failedTests = testResults.failCount
                def skippedTests = testResults.skipCount
                
                emailext (
                    subject: "${currentBuild.result}: ${env.JOB_NAME} - Build #${env.BUILD_NUMBER}",
                    body: """
                        <html>
                        <body>
                            <h2>NexusAI Test Framework - Execution Report</h2>
                            <hr>
                            <h3>Build Information</h3>
                            <ul>
                                <li><b>Job:</b> ${env.JOB_NAME}</li>
                                <li><b>Build Number:</b> ${env.BUILD_NUMBER}</li>
                                <li><b>Status:</b> <span style="color: ${currentBuild.result == 'SUCCESS' ? 'green' : 'red'}">${currentBuild.result}</span></li>
                                <li><b>Duration:</b> ${currentBuild.durationString}</li>
                                <li><b>Started By:</b> ${currentBuild.getBuildCauses()[0].shortDescription}</li>
                            </ul>
                            
                            <h3>Test Results</h3>
                            <ul>
                                <li><b>Total Tests:</b> ${totalTests}</li>
                                <li><b>Passed:</b> <span style="color: green">${passedTests}</span></li>
                                <li><b>Failed:</b> <span style="color: red">${failedTests}</span></li>
                                <li><b>Skipped:</b> ${skippedTests}</li>
                                <li><b>Success Rate:</b> ${totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : 0}%</li>
                            </ul>
                            
                            <h3>Links</h3>
                            <ul>
                                <li><a href="${env.BUILD_URL}">Build Console Output</a></li>
                                <li><a href="${env.BUILD_URL}Playwright_20Test_20Report/">HTML Test Report</a></li>
                                <li><a href="${env.BUILD_URL}testReport/">JUnit Test Report</a></li>
                                <li><a href="${env.BUILD_URL}artifact/">Build Artifacts</a></li>
                            </ul>
                            
                            <hr>
                            <p><i>This is an automated email from Jenkins CI/CD Pipeline</i></p>
                        </body>
                        </html>
                    """,
                    to: '${env.TEAM_EMAIL}',
                    mimeType: 'text/html',
                    attachLog: true,
                    attachmentsPattern: 'test-results/junit.xml'
                )
            }
        }
        success {
            echo 'Pipeline completed successfully!'
        }
        failure {
            echo 'Pipeline failed. Check logs for details.'
        }
    }
}
