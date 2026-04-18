# 🚀 ModelMarket — Decentralized AI Model Marketplace

ModelMarket is a blockchain-powered AI marketplace that enables developers to monetize their AI architectures directly and transparently through decentralized compute nodes.

---

## 🛠️ System Overview

The system consists of three main components:
1.  **Frontend**: A premium React-based dashboard for discovering, deploying, and managing AI models.
2.  **Backend (Node.js)**: An orchestration layer that bridges the frontend, blockchain events, and AI inference nodes.
3.  **Smart Contracts**: Handles on-chain registration, payments, and revenue distribution.

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- npm or pnpm
- MetaMask browser extension

### 1. Backend Setup
```bash
cd server
npm install
```
Create a `.env` file in the `server` directory:
```env
PORT=3001
RPC_URL=https://rpc-amoy.polygon.technology
CONTRACT_ADDRESS=0x...
PRIVATE_KEY=your_private_key
FASTAPI_URL=http://localhost:8000
```
Start the server:
```bash
npm start
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🏗️ Architecture

- **Frontend**: React, Vite, Ethers.js, Lucide React, Framer Motion.
- **Backend**: Express.js, Ethers.js (Event Listeners), Node.js.
- **Blockchain**: Polygon Amoy Testnet (configurable).
- **Storage**: IPFS for model weights and metadata.

---

## 👥 Target Users

- **AI Developers**: Monetize models without losing control.
- **App Developers**: Affordable, specialized models with trustless access.

---

## 🎯 MVP Scope
- Model registration on-chain.
- Pay-per-inference access.
- Real-time earnings tracking.
- Wallet-based authentication.

---

## 📜 License
MIT License
