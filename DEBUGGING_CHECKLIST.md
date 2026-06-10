# 🔍 Solana Sweeper Debugging Checklist

**Use this checklist to systematically harden your sweeper bot using the debugging agent.**

## 🚨 IMMEDIATE FIXES NEEDED

### **1. Current Code Analysis Results**

✅ **STRENGTHS IDENTIFIED:**
- Good retry logic with exponential backoff
- Proper error handling structure
- Safe minimum balance buffer
- Sequential wallet processing
- Clean async/await usage

⚠️ **VULNERABILITIES DETECTED:**

#### **A. RPC Rate Limiting Issues**
- **Location**: `getTokenAccounts()`, `isTokenAccountEmpty()`
- **Problem**: No rate limiting between RPC calls
- **Impact**: Could hit RPC endpoint limits with many accounts

#### **B. Account Busy Conflicts**
- **Location**: Token account closing loop (line 209-231)
- **Problem**: No handling for "Account in use" errors
- **Impact**: Transaction failures during concurrent operations

#### **C. Blockhash Expiration Risk**
- **Location**: `transferSOL()` function
- **Problem**: No recent blockhash refresh
- **Impact**: Transactions could fail on slow operations

#### **D. Memory Security**
- **Location**: `sweepWallet()` function
- **Problem**: Private keys remain in memory
- **Impact**: Potential security exposure

#### **E. Fee Calculation Edge Cases**
- **Location**: SOL transfer logic (line 244-260)
- **Problem**: Static fee assumptions
- **Impact**: Could fail during network congestion

---

## 🔧 REQUIRED HARDENING FIXES

### **Fix 1: Add RPC Rate Limiting**
```typescript
// Add to top of file
const RPC_DELAY = 100; // 100ms between calls
let lastRpcCall = 0;

async function rateLimitedRpcCall<T>(operation: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const timeSinceLastCall = now - lastRpcCall;
  
  if (timeSinceLastCall < RPC_DELAY) {
    await sleep(RPC_DELAY - timeSinceLastCall);
  }
  
  lastRpcCall = Date.now();
  return await operation();
}
```

### **Fix 2: Enhanced Token Account Closing**
```typescript
async function closeTokenAccountSafely(
  wallet: Keypair, 
  tokenAccountPubkey: PublicKey,
  maxRetries: number = 5
): Promise<string | null> {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await withRetry(async () => {
        const signature = await closeAccount(
          connection,
          wallet,
          tokenAccountPubkey,
          wallet.publicKey,
          wallet
        );
        
        await connection.confirmTransaction(signature, "confirmed");
        return signature;
      }, `Closing token account ${tokenAccountPubkey.toBase58()}`);
    } catch (error) {
      if (error.message.includes('Account in use') && attempt < maxRetries - 1) {
        console.log(`  ⏳ Account busy, waiting ${(attempt + 1) * 500}ms...`);
        await sleep((attempt + 1) * 500);
        continue;
      }
      throw error;
    }
  }
  return null;
}
```

### **Fix 3: Dynamic Fee Calculation**
```typescript
async function calculateSafeTransferAmount(walletPublicKey: PublicKey): Promise<{
  transferable: number;
  estimatedFee: number;
}> {
  try {
    // Get recent blockhash for fee calculation
    const { feeCalculator } = await connection.getRecentBlockhash();
    const estimatedFee = feeCalculator.lamportsPerSignature * 2; // 2 signatures for safety
    
    const balance = await connection.getBalance(walletPublicKey);
    const minBuffer = MIN_SOL_BALANCE * LAMPORTS_PER_SOL;
    const totalReserve = estimatedFee + minBuffer;
    
    return {
      transferable: Math.max(0, balance - totalReserve),
      estimatedFee
    };
  } catch (error) {
    console.error('Fee calculation failed, using conservative estimate');
    const balance = await connection.getBalance(walletPublicKey);
    const conservativeFee = 10000; // 0.00001 SOL conservative estimate
    const minBuffer = MIN_SOL_BALANCE * LAMPORTS_PER_SOL;
    
    return {
      transferable: Math.max(0, balance - conservativeFee - minBuffer),
      estimatedFee: conservativeFee
    };
  }
}
```

### **Fix 4: Memory Security Enhancement**
```typescript
async function sweepWalletSecurely(secret: number[], walletIndex: number) {
  const secretArray = Uint8Array.from(secret);
  let wallet: Keypair | null = null;
  
  try {
    wallet = Keypair.fromSecretKey(secretArray);
    
    // Immediately clear the secret from memory
    secretArray.fill(0);
    secret.length = 0;
    
    // ... rest of wallet processing ...
    
  } finally {
    // Clear wallet from memory
    if (wallet) {
      wallet.secretKey.fill(0);
    }
  }
}
```

### **Fix 5: Enhanced Error Recovery**
```typescript
async function withAdvancedRetry<T>(
  operation: () => Promise<T>,
  operationName: string,
  maxAttempts: number = 5
): Promise<T | null> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      const errorMessage = error.message.toLowerCase();
      
      // Categorize errors
      const isRetryable = 
        errorMessage.includes('429') ||          // Rate limit
        errorMessage.includes('timeout') ||      // Timeout
        errorMessage.includes('502') ||          // Bad gateway
        errorMessage.includes('503') ||          // Service unavailable
        errorMessage.includes('blockhash') ||    // Blockhash issues
        errorMessage.includes('nonce');          // Nonce mismatch
      
      const isCritical = 
        errorMessage.includes('insufficient') || // Insufficient funds
        errorMessage.includes('invalid') ||      // Invalid account
        errorMessage.includes('not found');      // Account not found
      
      if (isCritical) {
        console.error(`  💀 Critical error in ${operationName}: ${error.message}`);
        return null;
      }
      
      if (!isRetryable || attempt === maxAttempts) {
        console.error(`  ❌ ${operationName} failed after ${maxAttempts} attempts: ${error.message}`);
        return null;
      }
      
      const delay = Math.min(1000 * Math.pow(2, attempt - 1), 10000); // Cap at 10s
      console.log(`  ⚠️ ${operationName} attempt ${attempt}/${maxAttempts} failed, retrying in ${delay}ms...`);
      await sleep(delay);
    }
  }
  return null;
}
```

---

## 🧪 TESTING PROTOCOL

### **Pre-Production Tests**
1. **Small Batch Test**: Test with 1-2 wallets first
2. **Error Simulation**: Temporarily break RPC connection
3. **Memory Leak Check**: Monitor memory usage over time
4. **Rate Limit Test**: Run against rate-limited RPC endpoint
5. **Concurrent Load**: Test with multiple wallet batches

### **Production Monitoring**
```typescript
// Add these metrics to your bot
const metrics = {
  walletsProcessed: 0,
  accountsClosed: 0,
  totalSolRecovered: 0,
  errors: 0,
  retries: 0,
  startTime: Date.now()
};

// Log metrics periodically
setInterval(() => {
  const runtime = (Date.now() - metrics.startTime) / 1000;
  console.log(`📊 Runtime: ${runtime}s | Wallets: ${metrics.walletsProcessed} | Accounts: ${metrics.accountsClosed} | Errors: ${metrics.errors}`);
}, 30000);
```

---

## 🚀 DEPLOYMENT CHECKLIST

**Pre-Deployment:**
- [ ] All fixes implemented and tested
- [ ] Error handling covers all identified scenarios
- [ ] Memory security measures in place
- [ ] Rate limiting configured appropriately
- [ ] Monitoring and logging enhanced

**Production Settings:**
- [ ] Use confirmed commitment level
- [ ] Set conservative rate limits
- [ ] Enable detailed error logging
- [ ] Configure automatic restart on failure
- [ ] Set up alerting for critical errors

**Security Verification:**
- [ ] No private keys in logs
- [ ] Secrets cleared from memory
- [ ] Input validation in place
- [ ] Safe error messages only

---

## 🎯 NEXT ITERATION IMPROVEMENTS

After basic hardening is complete, consider:
1. **Connection pooling** for better RPC management
2. **Circuit breaker pattern** for failed endpoints
3. **Graceful shutdown** handling
4. **Progress persistence** across restarts
5. **Multi-RPC endpoint** failover

Use the debugging agent prompt to continuously improve and harden your sweeper bot!












