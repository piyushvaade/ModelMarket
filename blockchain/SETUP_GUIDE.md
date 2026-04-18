# Polygon Amoy Testnet Setup Guide

This guide provides the necessary steps to set up your environment for the Decentralized AI Marketplace.

## 1. MetaMask Network Configuration

Add the following network to your MetaMask wallet:

- **Network Name**: Polygon Amoy Testnet
- **New RPC URL**: `https://rpc-amoy.polygon.technology/`
- **Chain ID**: `80002`
- **Currency Symbol**: `MATIC`
- **Block Explorer URL**: [https://amoy.polygonscan.com/](https://amoy.polygonscan.com/)

### Steps to add:
1. Open MetaMask and click the network selector.
2. Select **Add network** -> **Add a network manually**.
3. Fill in the details above and click **Save**.

## 2. Getting Test MATIC (Faucets)

You need testnet MATIC tokens to pay for gas fees. Use the following links:

- **Official Polygon Faucet**: [https://faucet.polygon.technology/](https://faucet.polygon.technology/)
- **Chainlink Faucet**: [https://faucets.chain.link/](https://faucets.chain.link/)

## 3. Local Development Setup

### Prerequisites
- Node.js (v18+ recommended)
- npm

### Installation
In the `blockchain` directory, run:
```bash
npm install
```

### Environment Variables
Update the `.env` file in the `blockchain` directory with your details:
- `AMOY_RPC_URL`: Your RPC URL (e.g., from Alchemy or Infura).
- `PRIVATE_KEY`: Your MetaMask wallet private key (keep this secret!).
- `POLYGONSCAN_API_KEY`: Your API key from PolygonScan for contract verification.

### Compile Contracts
```bash
npx hardhat compile
```

### Deploy Contracts
```bash
npx hardhat run scripts/deploy.js --network amoy
```

## 4. Contract Verification (PolygonScan)

Verification makes your source code public and allows users/backend to interact with the contract directly on the explorer.

### API Key Requirement
1. Create an account on [PolygonScan](https://polygonscan.com/).
2. Navigate to **API Keys** and generate a new key.
3. Add it to your `.env` file as `POLYGONSCAN_API_KEY`.

### Verification Commands
After deployment, run:
```bash
# Verify ModelRegistry
npx hardhat verify --network amoy DEPLOYED_MODEL_REGISTRY_ADDRESS

# Verify PaymentEscrow
npx hardhat verify --network amoy DEPLOYED_PAYMENT_ESCROW_ADDRESS
```

### Verification Success Checklist
- [ ] **Contract Tab**: Displays a green checkmark and the source code.
- [ ] **Events Tab**: Emitted events (e.g., `ModelRegistered`) are decoded and readable.
- [ ] **Read/Write Contract**: Functions are accessible for direct interaction via the explorer.

### Example Verified Contract
You can view a typical verified contract on Amoy here:
[Example Verified Contract (Amoy)](https://amoy.polygonscan.com/address/0xc147b856E6c4c6C4c10A2E2C8A2016489370A11B#code)

## 5. End-to-End Flow Testing

You can verify the entire registration, request, and settlement flow using the provided test script. This will trigger transactions and log emitted events.

### Run Flow Test
```bash
npx hardhat run scripts/test_flow.js --network amoy
```

### Expected Output
The script will log the payload for each event:
- **ModelRegistered**: Confirms model metadata and price.
- **InferenceRequested**: Confirms payment deposit and request ID.
- **InferenceSettled**: Confirms payment release to the model owner.

## 6. Backend Event Listener

For production integration, use the `event_listener.js` script. It is designed to be highly reliable and ensures no events are missed.

### Key Features
- **Historical Sync**: Automatically scans missed blocks upon startup.
- **Deduplication**: Prevents processing the same transaction twice.
- **State Persistence**: Saves the last processed block to `last_block.json`.
- **Automatic Reconnect**: Retries connection if the RPC provider fails.

### Run Listener
```bash
node event_listener.js
```

### Example Structured Log
```json
{
  "timestamp": "2026-04-18T19:50:00Z",
  "event": "ModelRegistered",
  "block": 123456,
  "txHash": "0xabc...",
  "data": {
    "modelId": "1",
    "owner": "0x...",
    "cid": "Qm...",
    "price": "100000000000000000"
  }
}
```

## 7. Frontend Integration

To integrate MetaMask into your web application, follow the guidelines in the **[FRONTEND_INTEGRATION.md](file:///c:/Users/piyus/Desktop/Mavericks_Syn3rgy_ShahidAhmedJikariyaShaikh/blockchain/FRONTEND_INTEGRATION.md)**.

### Key UX Considerations
- **Network Awareness**: The app automatically prompts users to switch to Amoy.
- **Gas Buffer**: Transactions include a 20% gas buffer for reliability.
- **Error Handling**: Mapping for common MetaMask errors (Rejected, Insufficient Gas, etc.).

## 8. Full Layer Validation

To ensure the entire pipeline (MetaMask → Smart Contract → Backend) is working perfectly, follow the **[FULL_LAYER_VALIDATION.md](file:///c:/Users/piyus/Desktop/Mavericks_Syn3rgy_ShahidAhmedJikariyaShaikh/blockchain/FULL_LAYER_VALIDATION.md)**.

### Validation Checklist
- [ ] Execution Log Verification
- [ ] Failure Scenario Analysis
- [ ] Tactical Debugging
