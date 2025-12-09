import { chromium } from '@playwright/test';
import { CodegenRecorder } from '../src/codegen/CodegenRecorder';
import * as readline from 'readline';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

async function main() {
  const url = process.argv[2] || 'https://www.myntra.com';
  const testName = process.argv[3] || 'recorded-test';
  
  console.log('🎬 Playwright Codegen Recorder');
  console.log('================================');
  console.log(`URL: ${url}`);
  console.log(`Test Name: ${testName}`);
  console.log('\nBrowser will open. Interact with the page.');
  console.log('Press ENTER when done to generate test code.\n');
  
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();
  
  const recorder = new CodegenRecorder();
  await recorder.startRecording(page);
  
  await page.goto(url);
  
  await new Promise<void>((resolve) => {
    rl.question('Press ENTER to stop recording...', () => {
      resolve();
    });
  });
  
  const actions = recorder.stopRecording();
  const testCode = recorder.generateTest(testName);
  recorder.saveRecording(testName);
  
  await browser.close();
  rl.close();
  
  console.log('\n✅ Recording Complete!');
  console.log(`📊 Actions Recorded: ${actions.length}`);
  console.log(`💾 Saved to: recordings/${testName}.json`);
  console.log('\n📝 Generated Test Code:\n');
  console.log(testCode);
  console.log('\n🎯 Suggested Locators:');
  actions.forEach((action, i) => {
    console.log(`\n${i + 1}. ${action.type.toUpperCase()}: ${action.selector}`);
    console.log(`   Alternatives: ${action.suggestedLocators.slice(0, 3).join(', ')}`);
  });
}

main().catch(console.error);
