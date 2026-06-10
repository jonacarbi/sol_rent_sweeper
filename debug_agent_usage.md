# 🤖 How to Use the Debugging Agent

This guide shows you exactly how to use the debugging agent prompt to continuously improve your Solana sweeper bot.

## 🚀 Quick Start

### 1. **Set Up the Agent in Cursor**
Copy the content from `debugging_agent_prompt.md` and use it as a system message when working with your sweeper code.

### 2. **Run Analysis Sessions**
Use these prompts with the debugging agent:

```
"Analyze the current sweeper.ts file and identify the top 3 critical issues that could cause production failures."
```

```
"I'm getting 'Account in use' errors when closing token accounts. What's the best fix?"
```

```
"The bot is hitting RPC rate limits. How should I implement proper rate limiting?"
```

---

## 📋 Systematic Debugging Workflow

### **Phase 1: Critical Issues (Day 1)**
1. **Security Vulnerabilities**
   ```
   Prompt: "Check for any private key exposure risks in the current code"
   ```

2. **Transaction Failures**
   ```
   Prompt: "Identify all scenarios where transactions could fail and add proper error handling"
   ```

3. **Memory Leaks**
   ```
   Prompt: "Review the code for potential memory leaks and resource management issues"
   ```

### **Phase 2: Performance Issues (Day 2)**
1. **RPC Optimization**
   ```
   Prompt: "Optimize RPC calls to handle rate limiting and reduce API usage"
   ```

2. **Batch Processing**
   ```
   Prompt: "Implement efficient batching for processing multiple wallets"
   ```

3. **Error Recovery**
   ```
   Prompt: "Enhance error recovery with proper retry logic and backoff strategies"
   ```

### **Phase 3: Production Hardening (Day 3)**
1. **Monitoring & Logging**
   ```
   Prompt: "Add production-grade logging and monitoring without exposing sensitive data"
   ```

2. **Graceful Shutdown**
   ```
   Prompt: "Implement graceful shutdown handling and cleanup procedures"
   ```

3. **Configuration Management**
   ```
   Prompt: "Review and improve configuration management for different environments"
   ```

---

## 🎯 Example Debugging Sessions

### **Session 1: Rate Limiting Issues**

**Your Prompt:**
```
I'm running the sweeper with 50 wallets and getting HTTP 429 errors from the RPC endpoint. 
The current code processes accounts immediately without any rate limiting. 
How should I fix this?
```

**Expected Agent Response:**
```
🚨 DETECTED: RPC rate limiting causing transaction failures
📍 LOCATION: getTokenAccounts() and isTokenAccountEmpty() functions
⚠️ IMPACT: Bot will fail to process wallets, potentially missing recoverable SOL

// ❌ BEFORE (no rate limiting)
const accounts = await connection.getTokenAccountsByOwner(wallet.publicKey, { programId });

// ✅ AFTER (with rate limiting)
const accounts = await rateLimitedRpcCall(() => 
  connection.getTokenAccountsByOwner(wallet.publicKey, { programId })
);

💡 WHY: RPC endpoints have request limits to prevent abuse
🔧 BENEFIT: Ensures reliable operation without hitting rate limits
```

### **Session 2: Memory Security**

**Your Prompt:**
```
Analyze the current sweeper code for any security vulnerabilities, 
especially around private key handling and memory management.
```

**Expected Agent Response:**
```
🚨 DETECTED: Private keys remaining in memory after wallet processing
📍 LOCATION: sweepWallet() function, secret parameter handling
⚠️ IMPACT: Memory dumps could expose private keys

// ❌ BEFORE (keys persist in memory)
const wallet = Keypair.fromSecretKey(Uint8Array.from(secret));

// ✅ AFTER (secure memory handling)
const secretArray = Uint8Array.from(secret);
const wallet = Keypair.fromSecretKey(secretArray);
// Clear immediately
secretArray.fill(0);
secret.length = 0;

💡 WHY: Private keys should have minimal memory exposure time
🔧 BENEFIT: Reduces risk of key extraction from memory dumps
```

---

## 🔄 Iterative Improvement Process

### **Week 1: Foundation**
- Fix critical security issues
- Implement basic error handling
- Add rate limiting

### **Week 2: Reliability**
- Enhanced retry logic
- Better transaction confirmation
- Memory management improvements

### **Week 3: Performance**
- Batch processing optimization
- Connection pool management
- Monitoring and metrics

### **Week 4: Production**
- Load testing
- Error alerting
- Documentation and runbooks

---

## 📊 Monitoring Your Progress

Track these metrics to measure improvement:

```typescript
// Add to your sweeper code
const botMetrics = {
  successfulWallets: 0,
  failedWallets: 0,
  totalAccountsClosed: 0,
  totalSolRecovered: 0,
  retryAttempts: 0,
  errorTypes: new Map<string, number>(),
  averageProcessingTime: 0
};

// Use this data to ask the agent for optimizations
```

### **Analysis Prompts:**
```
"Based on these metrics: 10% wallet failure rate, average 3 retries per wallet, 
and 'Account in use' being 60% of errors - what should I optimize first?"
```

```
"The bot processes 1 wallet per minute on average. How can I improve throughput 
while maintaining reliability?"
```

---

## 🛡️ Continuous Security Review

### **Monthly Security Checks:**
```
"Perform a comprehensive security audit of the current sweeper code, 
focusing on any new vulnerabilities introduced since the last review."
```

### **Before Major Updates:**
```
"I'm adding [new feature]. Review this change for any security implications 
or reliability issues it might introduce."
```

### **Performance Regression Checks:**
```
"The bot is running slower than before. Analyze recent changes and identify 
performance regressions."
```

---

## 🎯 Success Indicators

Your bot is production-ready when the debugging agent responds with:

✅ **"No critical security vulnerabilities detected"**
✅ **"Error handling covers all common failure scenarios"**  
✅ **"Resource management is properly implemented"**
✅ **"Performance optimizations are in place"**
✅ **"Monitoring and alerting are comprehensive"**

---

## 🚨 Emergency Debugging

If your bot fails in production:

### **Immediate Response:**
```
"URGENT: The sweeper bot failed with [error message]. 
Provide immediate fix and explain root cause."
```

### **Post-Incident:**
```
"Analyze this production failure and recommend preventive measures 
to avoid similar issues in the future."
```

---

Remember: The debugging agent is most effective when you provide specific error messages, metrics, and context about your production environment. The more detail you give, the better the fixes will be!












