/**
 * 🧪 Test Script for Wallet Agent
 * 
 * This script demonstrates the wallet agent functionality with different key formats.
 * Run: npx ts-node test-wallet-agent.ts
 */

import { detectKeyFormat, normalizePrivateKey } from './wallet-agent';

// Test data (these are NOT real private keys - just for testing)
const testKeys = {
  base58: "5HueCGU8rMjxEXxiPuD5BDu9Gv9aJV9nH5J4rDk9hB2pQ1kT3vE8zF7wX6yZ2aB",
  jsonArray: "[21,54,99,123,87,45,12,234,156,78,90,201,67,145,23,189,34,112,76,98,123,45,167,89,210,134,56,178,92,145,67,234,98,12,167,89,203,45,178,123,67,89,234,156,78,201,134,45,189,67,123,89,145,234,67,178,123,45,189,67,89,234,156,78]",
  invalid: "not-a-valid-key"
};

function testKeyFormat(name: string, key: string) {
  console.log(`\n🧪 Testing ${name}:`);
  console.log(`Input: ${key.substring(0, 50)}${key.length > 50 ? '...' : ''}`);
  
  try {
    const format = detectKeyFormat(key);
    console.log(`✅ Detected format: ${format}`);
    
    if (format !== 'unknown') {
      const normalized = normalizePrivateKey(key);
      console.log(`✅ Normalized length: ${normalized.length} bytes`);
      console.log(`✅ First 8 bytes: [${normalized.slice(0, 8).join(', ')}]`);
    }
  } catch (error) {
    console.log(`❌ Error: ${error}`);
  }
}

function main() {
  console.log("🧪 Wallet Agent Test Suite");
  console.log("===========================");
  
  testKeyFormat("Base58 Format", testKeys.base58);
  testKeyFormat("JSON Array Format", testKeys.jsonArray);
  testKeyFormat("Invalid Format", testKeys.invalid);
  
  console.log("\n✨ Test complete!");
  console.log("\n💡 To add a real wallet, use:");
  console.log('npm run add-wallet "your-private-key-here"');
}

if (require.main === module) {
  main();
}












