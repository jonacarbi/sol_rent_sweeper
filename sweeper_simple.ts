/**
 * 🚀 Simple Solana Rent Sweeper - Fixed Version
 */

import { 
  Connection, 
  Keypair, 
  PublicKey, 
  SystemProgram, 
  Transaction, 
  sendAndConfirmTransaction,
  LAMPORTS_PER_SOL 
} from "@solana/web3.js";
import { 
  TOKEN_PROGRAM_ID,
  getAssociatedTokenAddress,
  closeAccount,
  getAccount
} from "@solana/spl-token";
import * as fs from "fs";
import * as dotenv from "dotenv";

// Load environment variables
dotenv.config();

// Configuration
const DESTINATION_ADDRESS = new PublicKey(process.env.DESTINATION_ADDRESS || "");
const RPC_ENDPOINT = process.env.RPC_ENDPOINT || "https://api.mainnet-beta.solana.com";
const MIN_SOL_BALANCE = 0.005; // Minimum SOL to keep for fees (in SOL)
const RETRY_ATTEMPTS = 3;
const RETRY_DELAY = 1000; // 1 second
const WALLET_DELAY = 7000; // 7 seconds between wallets

// Validate configuration
if (!process.env.DESTINATION_ADDRESS) {
  console.error("❌ Error: DESTINATION_ADDRESS not set in .env file");
  process.exit(1);
}

// Initialize connection
const connection = new Connection(RPC_ENDPOINT, "confirmed");

/**
 * Load wallets from wallets.json with error handling
 */
function loadWallets(): number[][] {
  try {
    if (!fs.existsSync("wallets.json")) {
      console.error("❌ Error: wallets.json file not found");
      process.exit(1);
    }
    
    const data = fs.readFileSync("wallets.json", "utf-8");
    const walletKeys: number[][] = JSON.parse(data);
    
    if (!Array.isArray(walletKeys) || walletKeys.length === 0) {
      console.error("❌ Error: wallets.json must contain an array of private key arrays");
      process.exit(1);
    }
    
    // Validate each wallet secret key
    for (let i = 0; i < walletKeys.length; i++) {
      const wallet = walletKeys[i];
      
      if (!Array.isArray(wallet)) {
        console.error(`❌ Error: Wallet ${i + 1} is not an array`);
        process.exit(1);
      }
      
      if (wallet.length !== 64) {
        console.error(`❌ Error: Wallet ${i + 1} has invalid secret key size (${wallet.length} bytes, expected 64)`);
        process.exit(1);
      }
    }
    
    console.log(`✅ Validated ${walletKeys.length} wallet(s) with correct secret key format`);
    return walletKeys;
  } catch (error) {
    console.error("❌ Error reading wallets.json:", error);
    process.exit(1);
  }
}

/**
 * Sleep utility for retry delays
 */
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Simple retry wrapper
 */
async function withRetry<T>(
  operation: () => Promise<T>, 
  operationName: string, 
  maxAttempts: number = RETRY_ATTEMPTS
): Promise<T | null> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      const errorMessage = (error as Error).message?.toLowerCase() || String(error).toLowerCase();
      
      console.error(`  ⚠️ ${operationName} attempt ${attempt}/${maxAttempts} failed:`, (error as Error).message || String(error));
      
      if (attempt === maxAttempts) {
        console.error(`  ❌ ${operationName} failed after ${maxAttempts} attempts`);
        return null;
      }
      
      const delay = RETRY_DELAY * attempt;
      console.log(`  ⏳ Retrying ${operationName} in ${delay}ms...`);
      await sleep(delay);
    }
  }
  return null;
}

/**
 * Sweep function for a single wallet
 */
async function sweepWallet(secret: number[], walletIndex: number) {
  try {
    const wallet = Keypair.fromSecretKey(Uint8Array.from(secret));
    const walletAddress = wallet.publicKey.toBase58();
    
    console.log(`\n🔑 [${walletIndex + 1}] Sweeping wallet: ${walletAddress}`);
    
    // Get initial SOL balance
    const initialBalance = await connection.getBalance(wallet.publicKey);
    console.log(`  💰 Initial balance: ${(initialBalance / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
    
    // Get all token accounts
    console.log("  🔍 Finding token accounts...");
    const tokenAccounts = await connection.getTokenAccountsByOwner(wallet.publicKey, {
      programId: TOKEN_PROGRAM_ID,
    });
    console.log(`  📄 Found ${tokenAccounts.value.length} token accounts`);
    
    // Check and close empty token accounts
    let closedAccounts = 0;
    
    for (const tokenAccount of tokenAccounts.value) {
      const tokenAccountAddress = tokenAccount.pubkey.toBase58();
      console.log(`  🔍 Checking account: ${tokenAccountAddress}`);
      
      try {
        const accountInfo = await getAccount(connection, tokenAccount.pubkey);
        const isEmpty = accountInfo.amount === 0n;
        
        if (isEmpty) {
          console.log(`  🗑️ Closing empty account: ${tokenAccountAddress}`);
          
          const signature = await closeAccount(
            connection,
            wallet,
            tokenAccount.pubkey,
            wallet.publicKey,
            wallet
          );
          
          await connection.confirmTransaction(signature, "confirmed");
          closedAccounts++;
          console.log(`  ✅ Closed account | tx: ${signature}`);
        } else {
          console.log(`  ⏭️ Skipping non-empty account`);
        }
      } catch (error) {
        console.log(`  ❌ Error checking/closing account: ${error}`);
      }
    }
    
    console.log(`  📊 Summary: Closed ${closedAccounts} accounts`);
    
    // Get final balance and transfer SOL
    console.log("  💸 Preparing SOL transfer...");
    await sleep(2000); // Wait for balance to update
    
    const finalBalance = await connection.getBalance(wallet.publicKey);
    const minBalanceLamports = MIN_SOL_BALANCE * LAMPORTS_PER_SOL;
    
    console.log(`  💰 Final balance: ${(finalBalance / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
    
    if (finalBalance > minBalanceLamports) {
      const lamportsToSend = finalBalance - minBalanceLamports;
      const solToSend = lamportsToSend / LAMPORTS_PER_SOL;
      
      console.log(`  📤 Sending ${solToSend.toFixed(6)} SOL to destination...`);
      
      const transaction = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: wallet.publicKey,
          toPubkey: DESTINATION_ADDRESS,
          lamports: lamportsToSend,
        })
      );
      
      const transferSignature = await sendAndConfirmTransaction(
        connection,
        transaction,
        [wallet],
        { commitment: "confirmed" }
      );
      
      console.log(`  ✅ Transfer successful | tx: ${transferSignature}`);
    } else {
      console.log(`  ⏭️ Skipping transfer (insufficient balance)`);
    }
    
  } catch (error) {
    console.error(`❌ Error processing wallet ${walletIndex + 1}:`, error);
  }
}

/**
 * MAIN EXECUTION
 */
async function main() {
  console.log(`\n🚀 Starting Simple Solana Rent Sweeper`);
  console.log(`📡 RPC Endpoint: ${RPC_ENDPOINT}`);
  console.log(`🎯 Destination: ${DESTINATION_ADDRESS.toBase58()}`);
  
  // Load wallets
  const walletKeys = loadWallets();
  console.log(`📚 Loaded ${walletKeys.length} wallets`);
  
  // Verify connection
  try {
    const version = await connection.getVersion();
    console.log(`✅ Connected to Solana cluster (version: ${version["solana-core"]})`);
  } catch (error) {
    console.error("❌ Failed to connect to Solana cluster:", error);
    process.exit(1);
  }
  
  // Process each wallet
  for (let i = 0; i < walletKeys.length; i++) {
    await sweepWallet(walletKeys[i], i);
    
    // Delay between wallets to avoid rate limiting
    if (i < walletKeys.length - 1) {
      console.log(`⏳ Waiting ${WALLET_DELAY/1000} seconds before next wallet...`);
      await sleep(WALLET_DELAY);
    }
  }
  
  console.log("\n✨ Sweep complete!");
}

// Handle uncaught errors gracefully
process.on('unhandledRejection', (error) => {
  console.error('❌ Unhandled error:', error);
  process.exit(1);
});

// Run the main function
main().catch((error) => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});












