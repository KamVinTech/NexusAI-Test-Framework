import { test, expect } from '@playwright/test';
import { CodegenRecorder } from '../../src/codegen/CodegenRecorder';

test.describe('Codegen Integration Demo', () => {
  
  test('Record and generate test from Myntra interactions', async ({ page }) => {
    const recorder = new CodegenRecorder();
    await recorder.startRecording(page);
    
    await page.goto('https://www.myntra.com');
    await page.waitForTimeout(3000);
    
    const searchBox = page.locator('input[placeholder*="Search"]').first();
    await searchBox.waitFor({ state: 'visible', timeout: 10000 });
    await searchBox.click();
    await searchBox.fill('shirts');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(2000);
    
    const actions = recorder.stopRecording();
    const testCode = recorder.generateTest('myntra-search-test');
    recorder.saveRecording('myntra-search-demo');
    
    console.log('\n📊 Recorded Actions:', actions.length);
    console.log('\n📝 Generated Test:\n', testCode);
    console.log('\n🎯 Locator Suggestions:');
    actions.forEach((action, i) => {
      console.log(`${i + 1}. ${action.type}: ${action.selector}`);
      console.log(`   Alternatives: ${action.suggestedLocators.join(', ')}`);
    });
    
    expect(actions.length).toBeGreaterThan(0);
    expect(testCode).toContain('test(');
  });

  test('Verify optimal locator suggestions', async ({ page }) => {
    const recorder = new CodegenRecorder();
    await recorder.startRecording(page);
    
    await page.goto('https://www.myntra.com');
    await page.waitForTimeout(2000);
    
    const searchBox = page.locator('input[placeholder*="Search"]').first();
    await searchBox.click();
    
    const actions = recorder.stopRecording();
    
    expect(actions.length).toBeGreaterThan(0);
    
    const clickAction = actions.find(a => a.type === 'click');
    if (clickAction) {
      console.log('\n✅ Click Action Captured:');
      console.log('Primary Selector:', clickAction.selector);
      console.log('Suggested Alternatives:', clickAction.suggestedLocators);
      
      expect(clickAction.suggestedLocators.length).toBeGreaterThan(0);
    }
  });
});
