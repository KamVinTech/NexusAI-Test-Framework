#!/usr/bin/env ts-node

/**
 * Clear Healing Cache Script
 * 
 * Clears the locator healing cache to force re-healing of all locators.
 * Useful when you want to test healing logic or reset after major DOM changes.
 */

import { LocatorHealer } from '../LocatorHealer';
import { Logger } from '../../core/Logger';

async function clearHealingCache() {
  const logger = new Logger('ClearHealingCache');
  
  try {
    logger.info('Clearing locator healing cache...');
    
    const healer = new LocatorHealer();
    healer.clearCache();
    
    logger.info('✅ Healing cache cleared successfully');
    logger.info('All locators will be re-healed on next failure');
    
  } catch (error) {
    logger.error('❌ Failed to clear healing cache', error);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  clearHealingCache();
}

export { clearHealingCache };