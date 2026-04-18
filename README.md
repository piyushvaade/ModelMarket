# 🚀 ModelMarket — Decentralized AI Model Marketplace

ModelMarket is a blockchain-powered AI marketplace that enables developers to monetize their AI architectures directly and transparently through decentralized compute nodes.

---

## 💡 Overview

### The Problem
The current AI ecosystem is heavily centralized, dominated by platforms like OpenAI, AWS, and Hugging Face. This leads to:
*   Loss of ownership for developers over their models.
*   Limited and opaque monetization opportunities.
*   High infrastructure dependency and costs.
*   Lack of transparency in revenue and usage.

### Our Solution
ModelMarket creates a **trustless ecosystem** where:
*   **Ownership**: Models are registered on-chain and linked to wallet identities.
*   **Storage**: Models are stored on IPFS (decentralized and immutable).
*   **Monetization**: Smart contracts enable pay-per-use access and automatic revenue distribution.
*   **Transparency**: All transactions and interactions are recorded on-chain.

---

## 🚀 Setup & Getting Started

### Prerequisites
- **Node.js**: v18+
- **MetaMask**: Browser extension for blockchain interaction
- **Python**: 3.10+ (for inference engine)

### 1. Backend Setup (Node.js)
```bash
cd server
npm install
```
Create a `.env` file in the `server` directory:
```env
PORT=3000
RPC_URL=https://rpc-amoy.polygon.technology
CONTRACT_ADDRESS=0x...
PRIVATE_KEY=your_private_key
FASTAPI_URL=http://localhost:8001
```
Start the server:
```bash
npm start
```

### 2. Frontend Setup (React)
```bash
cd frontend
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### 3. Inference Engine Setup (FastAPI)
```bash
cd inference
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
python main.py
```

---

## 🏗️ Architecture

- **Frontend**: React, Vite, Ethers.js, Lucide React, Framer Motion.
- **Backend (Orchestration)**: Node.js, Express.js, Ethers.js (Event Listeners).
- **Inference Layer**: FastAPI, Python, PyTorch.
- **Blockchain**: Polygon Amoy Testnet.
- **Storage**: IPFS for model weights and metadata.

---

## 👥 Target Users

### 1. AI Developers / Model Creators
- ML engineers and researchers wanting to monetize models without losing control.
- Need ownership, transparency, and direct earnings.

### 2. Application Developers / Model Consumers
- Developers building AI-powered applications needing affordable, specialized models.
- Want trustless access without platform lock-in.

---

## 🎯 MVP Scope

The MVP focuses on delivering a **working end-to-end pipeline**:
*   **Model Registration**: Upload and registration via IPFS + Blockchain.
*   **Marketplace**: Discovery portal for high-performance AI architectures.
*   **Pay-per-inference**: Secure access via smart contracts.
*   **Revenue Flow**: Automatic distribution of funds to model owners.
*   **Authentication**: Wallet-based login (MetaMask).

---

## ❌ Out of Scope (Post-MVP)
- Zero-knowledge proofs or advanced verification.
- Fully decentralized compute network (multi-node consensus).
- Tokenomics (staking, slashing, governance).
- Model encryption and privacy layers.

---

## 🛠 Technical Documentation

For detailed setup, deployment, and integration instructions, refer to the following guides in the `blockchain/` directory:

*   **[Setup Guide](file:///c:/Users/SHAHID/OneDrive/Desktop/check1/Mavericks_Syn3rgy/blockchain/SETUP_GUIDE.md)**: Network configuration, faucets, and deployment commands.
*   **[Smart Contract Interfaces](file:///c:/Users/SHAHID/OneDrive/Desktop/check1/Mavericks_Syn3rgy/blockchain/CONTRACT_INTERFACES.md)**: ABI details, events, and function signatures.
*   **[Frontend Integration](file:///c:/Users/SHAHID/OneDrive/Desktop/check1/Mavericks_Syn3rgy/blockchain/FRONTEND_INTEGRATION.md)**: MetaMask connection and transaction handling.
*   **[Full Layer Validation](file:///c:/Users/SHAHID/OneDrive/Desktop/check1/Mavericks_Syn3rgy/blockchain/FULL_LAYER_VALIDATION.md)**: End-to-end testing and troubleshooting.

---

## 📜 License
MIT License