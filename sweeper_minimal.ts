import { Connection, Keypair, PublicKey, SystemProgram, Transaction, sendAndConfirmTransaction, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID, closeAccount, getAccount } from "@solana/spl-token";
import * as fs from "fs";

const DESTINATION_ADDRESS = new PublicKey("69dHumVj3ZfhzfJwBVEeJBTzCXhCBrjeNcbLfQHdwvLb");
const connection = new Connection("https://api.mainnet-beta.solana.com", "confirmed");
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function main() {
  console.log("🚀 Starting Solana Rent Sweeper");
  
  const walletKeys: number[][] = JSON.parse(fs.readFileSync("wallets.json", "utf-8"));
  console.log(`📚 Loaded ${walletKeys.length} wallets`);
  
  for (let i = 0; i < walletKeys.length; i++) {
    try {
      const wallet = Keypair.fromSecretKey(Uint8Array.from(walletKeys[i]));
      console.log(`\n🔑 [${i + 1}] Sweeping wallet: ${wallet.publicKey.toBase58()}`);
      
      const initialBalance = await connection.getBalance(wallet.publicKey);
      console.log(`💰 Initial balance: ${(initialBalance / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
      
      console.log("🔍 Finding token accounts...");
      const tokenAccounts = await connection.getTokenAccountsByOwner(wallet.publicKey, { programId: TOKEN_PROGRAM_ID });
      console.log(`📄 Found ${tokenAccounts.value.length} token accounts`);
      
      let closedAccounts = 0;
      for (const tokenAccount of tokenAccounts.value) {
        try {
          const accountInfo = await getAccount(connection, tokenAccount.pubkey);
          if (accountInfo.amount === 0n) {
            console.log(`🗑️ Closing empty account: ${tokenAccount.pubkey.toBase58()}`);
            await closeAccount(connection, wallet, tokenAccount.pubkey, wallet.publicKey, wallet);
            closedAccounts++;
          }
        } catch (error) {
          console.log(`⏭️ Skipping account: ${tokenAccount.pubkey.toBase58()}`);
        }
      }
      
      console.log(`📊 Closed ${closedAccounts} accounts`);
      
      const finalBalance = await connection.getBalance(wallet.publicKey);
      const minBalance = 0.005 * LAMPORTS_PER_SOL;
      
      if (finalBalance > minBalance) {
        const lamportsToSend = finalBalance - minBalance;
        const transaction = new Transaction().add(
          SystemProgram.transfer({
            fromPubkey: wallet.publicKey,
            toPubkey: DESTINATION_ADDRESS,
            lamports: lamportsToSend,
          })
        );
        await sendAndConfirmTransaction(connection, transaction, [wallet]);
        console.log(`✅ Sent ${(lamportsToSend / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
      }
      
      if (i < walletKeys.length - 1) {
        const delay = Math.floor(Math.random() * 5000) + 5000;
        console.log(`⏳ Waiting ${(delay/1000).toFixed(1)} seconds...`);
        await sleep(delay);
      }
      
    } catch (error) {
      console.error(`❌ Error with wallet ${i + 1}:`, error);
    }
  }
  
  console.log("✨ Complete!");
}

main();












