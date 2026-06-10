/**
 * 🔑 Solana Wallet Key Normalization Agent
 * 
 * GOAL:
 * When the user provides a Solana private key in any format, normalize it 
 * into the correct format for the wallets.json file used by the sweeper bot.
 * 
 * Supported formats:
 * - Base58 string format (like Phantom exports)
 * - Solana CLI export format (64-byte array JSON)
 * - Raw Uint8Array JSON
 * 
 * Usage:
 * npx ts-node wallet-agent.ts "<private_key_in_any_format>"
 */

import * as fs from "fs";
import * as bs58 from "bs58";

/**
 * Detect the format of the input private key
 */
function detectKeyFormat(input: string): 'base58' | 'json_array' | 'unknown' {
  // Trim whitespace
  input = input.trim();
  
  // Check if it's JSON array format
  if (input.startsWith('[') && input.endsWith(']')) {
    try {
      const parsed = JSON.parse(input);
      if (Array.isArray(parsed)) {
        return 'json_array';
      }
    } catch {
      // Fall through to other checks
    }
  }
  
  // Check if it's a Base58 string (typical length 87-88 characters for private keys)
  if (input.length >= 80 && input.length <= 90 && /^[1-9A-HJ-NP-Za-km-z]+$/.test(input)) {
    return 'base58';
  }
  
  return 'unknown';
}

/**
 * Convert Base58 string to array of numbers
 */
function base58ToNumberArray(base58Key: string): number[] {
  try {
    const decoded = bs58.decode(base58Key);
    if (decoded.length !== 64) {
      throw new Error(`Invalid key length: ${decoded.length} bytes (expected 64)`);
    }
    return Array.from(decoded);
  } catch (error) {
    throw new Error(`Failed to decode Base58 key: ${error}`);
  }
}

/**
 * Validate and convert JSON array to number array
 */
function validateJsonArray(jsonArray: any): number[] {
  if (!Array.isArray(jsonArray)) {
    throw new Error("Input is not an array");
  }
  
  if (jsonArray.length !== 64) {
    throw new Error(`Invalid key length: ${jsonArray.length} bytes (expected 64)`);
  }
  
  // Validate all elements are valid bytes (0-255)
  for (let i = 0; i < jsonArray.length; i++) {
    const byte = jsonArray[i];
    if (!Number.isInteger(byte) || byte < 0 || byte > 255) {
      throw new Error(`Invalid byte at position ${i}: ${byte} (must be 0-255)`);
    }
  }
  
  return jsonArray;
}

/**
 * Normalize any private key format to number array
 */
function normalizePrivateKey(input: string): number[] {
  const format = detectKeyFormat(input);
  
  switch (format) {
    case 'base58':
      console.log("✅ Detected Base58 format");
      return base58ToNumberArray(input);
      
    case 'json_array':
      console.log("✅ Detected JSON array format");
      const parsed = JSON.parse(input);
      return validateJsonArray(parsed);
      
    default:
      throw new Error("❌ Unknown or invalid private key format. Expected Base58 string or JSON array.");
  }
}

/**
 * Load existing wallets.json or create empty array
 */
function loadExistingWallets(): number[][] {
  try {
    if (fs.existsSync("wallets.json")) {
      const data = fs.readFileSync("wallets.json", "utf-8");
      const wallets = JSON.parse(data);
      
      if (!Array.isArray(wallets)) {
        throw new Error("wallets.json must contain an array");
      }
      
      return wallets;
    } else {
      console.log("📝 wallets.json not found, will create new file");
      return [];
    }
  } catch (error) {
    throw new Error(`Failed to load wallets.json: ${error}`);
  }
}

/**
 * Save wallets to wallets.json
 */
function saveWallets(wallets: number[][]): void {
  try {
    const jsonContent = JSON.stringify(wallets, null, 2);
    fs.writeFileSync("wallets.json", jsonContent, "utf-8");
    console.log(`✅ Successfully saved ${wallets.length} wallet(s) to wallets.json`);
  } catch (error) {
    throw new Error(`Failed to save wallets.json: ${error}`);
  }
}

/**
 * Main function to process a private key and append to wallets.json
 */
function processPrivateKey(privateKeyInput: string): void {
  try {
    console.log("🔍 Analyzing private key format...");
    
    // Normalize the private key
    const normalizedKey = normalizePrivateKey(privateKeyInput);
    
    // Load existing wallets
    const existingWallets = loadExistingWallets();
    
    // Check for duplicates (compare the first few bytes to avoid exact match leakage)
    const isDuplicate = existingWallets.some(wallet => 
      wallet.length === 64 && 
      wallet.slice(0, 8).join(',') === normalizedKey.slice(0, 8).join(',')
    );
    
    if (isDuplicate) {
      console.log("⚠️ Warning: This wallet key appears to already exist in wallets.json");
      console.log("💡 Skipping duplicate addition");
      return;
    }
    
    // Add new wallet to the array
    existingWallets.push(normalizedKey);
    
    // Save updated wallets
    saveWallets(existingWallets);
    
    console.log("🎉 Wallet key successfully added to wallets.json");
    console.log(`📊 Total wallets: ${existingWallets.length}`);
    
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

/**
 * CLI Interface
 */
function main() {
  console.log("\n🔑 Solana Wallet Key Normalization Agent");
  console.log("==========================================\n");
  
  // Get private key from command line argument
  const privateKeyInput = process.argv[2];
  
  if (!privateKeyInput) {
    console.log("Usage: npx ts-node wallet-agent.ts \"<private_key>\"");
    console.log("\nSupported formats:");
    console.log("• Base58 string (Phantom export): \"5HueCGU8rMjxEXxiPuD5BDu...\"");
    console.log("• JSON array (CLI export): \"[123,45,67,...]\"");
    console.log("\nExample:");
    console.log("npx ts-node wallet-agent.ts \"5HueCGU8rMjxEXxiPuD5BDu...\"");
    process.exit(1);
  }
  
  processPrivateKey(privateKeyInput);
}

// Handle uncaught errors gracefully
process.on('unhandledRejection', (error) => {
  console.error('❌ Unhandled error:', error);
  process.exit(1);
});

// Run the main function
if (require.main === module) {
  main();
}

// Export functions for testing
export {
  detectKeyFormat,
  normalizePrivateKey,
  processPrivateKey
};












