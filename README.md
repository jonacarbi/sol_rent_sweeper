# 🚀 Solana Rent Sweeper

A production-grade TypeScript script for efficiently sweeping Solana wallets by closing empty SPL token accounts and consolidating SOL balances.

## 🎯 What It Does

1. **Finds Empty Token Accounts**: Scans each wallet for SPL token accounts with zero balance
2. **Closes Dust Accounts**: Reclaims rent from empty token accounts (~0.002 SOL each)
3. **Consolidates SOL**: Sends all recovered SOL plus existing balance to a destination address
4. **Batch Processing**: Handles multiple wallets efficiently with retry logic

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
# Copy the example environment file
cp .env-example .env

# Edit .env and set your destination address
nano .env
```

### 3. Add Your Wallets

**Option A: Using the Wallet Agent (Recommended)**
```bash
# Add a wallet from Base58 string (Phantom export format)
npm run add-wallet "5HueCGU8rMjxEXxiPuD5BDu..."

# Add a wallet from JSON array (Solana CLI format)  
npm run add-wallet "[21,54,99,123,87,45,12,234,...]"
```

**Option B: Manual Setup**
```bash
# Copy the example wallets file
cp wallets.json.example wallets.json

# Add your actual private keys (as arrays of numbers)
nano wallets.json
```

### 4. Run the Sweeper
```bash
npm run sweep
```

## 📁 Project Structure

```
sol_rent_sweeper/
├── sweeper.ts           # Main sweeper script
├── wallet-agent.ts      # Wallet key normalizer agent
├── package.json         # Dependencies
├── tsconfig.json        # TypeScript config
├── .env-example         # Environment template
├── wallets.json.example # Wallet template
└── README.md           # This file
```

## 🔧 Configuration

### Environment Variables (`.env`)

```env
# Required: Destination wallet address
DESTINATION_ADDRESS=YourMainWalletPublicKeyHere

# Optional: Custom RPC endpoint (defaults to mainnet)
RPC_ENDPOINT=https://api.mainnet-beta.solana.com
```

### Wallets Format (`wallets.json`)

```json
[
  [21, 54, 99, ...],  // First wallet private key array
  [32, 11, 200, ...]  // Second wallet private key array
]
```

> **Note**: Each array represents a private key in the same format as Solana CLI `id.json` files.

## 🔑 Wallet Agent

The included wallet agent automatically detects and converts Solana private keys from any format:

### Supported Formats
- **Base58 String**: `5HueCGU8rMjxEXxiPuD5BDu...` (Phantom wallet export)
- **JSON Array**: `[21,54,99,123,87,45,12,234,...]` (Solana CLI format)
- **Raw Uint8Array**: Auto-detected and validated

### Usage Examples
```bash
# From Phantom wallet export
npm run add-wallet "5HueCGU8rMjxEXxiPuD5BDu9Gv9aJV9nH5J4rDk9hB2pQ1kT3vE8zF7wX6yZ2aB"

# From Solana CLI keypair file
npm run add-wallet "[21,54,99,123,87,45,12,234,156,78,90,201,67,145,...]"

# Direct TypeScript usage
npx ts-node wallet-agent.ts "your-private-key-here"
```

### Safety Features
- **Format Detection**: Automatically identifies key format
- **Validation**: Ensures 64-byte key length and valid byte values
- **Duplicate Prevention**: Checks for existing keys before adding
- **Error Handling**: Clear error messages for invalid inputs

## ⚡️ Features

- **Production Ready**: Comprehensive error handling and retry logic
- **Safe Operations**: Keeps minimum SOL balance for transaction fees
- **Detailed Logging**: Clear progress reporting and transaction tracking
- **Efficient**: Batch processing with rate limiting
- **Configurable**: Adjustable parameters for different use cases
- **Smart Key Management**: Automatic private key format detection and conversion

## 🛡️ Safety Features

- **Balance Protection**: Maintains minimum SOL balance (0.005 SOL) for fees
- **Retry Logic**: Automatic retry with exponential backoff for failed operations
- **Validation**: Input validation and connection verification
- **Error Handling**: Graceful handling of network issues and account errors

## 📊 Example Output

```
🚀 Starting Solana Rent Sweeper
📡 RPC Endpoint: https://api.mainnet-beta.solana.com
🎯 Destination: ABC123...XYZ789
💰 Minimum SOL balance to keep: 0.005 SOL
📚 Loaded 2 wallets
✅ Connected to Solana cluster

🔑 [1] Sweeping wallet: DEF456...UVW012
💰 Initial balance: 0.012345 SOL
📄 Found 15 token accounts
✅ Closed account | tx: abc123...
📊 Summary: Closed 12 accounts, recovered ~0.024471 SOL
✅ Transfer successful | tx: def456...
💸 Sent 0.031816 SOL to ABC123...XYZ789

✨ Sweep complete!
```

## 🔒 Security Notes

- Never commit your actual `.env` or `wallets.json` files to version control
- Use environment variables or secure key management in production
- Consider using a hardware wallet for the destination address
- Test with small amounts on devnet first

## 📝 License

MIT License - See LICENSE file for details
