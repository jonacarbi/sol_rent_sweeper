console.log("Starting debug...");

import * as dotenv from "dotenv";
console.log("Loaded dotenv");

dotenv.config();
console.log("Configured dotenv");

import { Connection, PublicKey } from "@solana/web3.js";
console.log("Loaded Solana imports");

const DESTINATION_ADDRESS = new PublicKey("69dHumVj3ZfhzfJwBVEeJBTzCXhCBrjeNcbLfQHdwvLb");
console.log("Created destination address");

const connection = new Connection("https://api.mainnet-beta.solana.com", "confirmed");
console.log("Created connection");

console.log("✅ All imports and setup complete - no hanging!");












