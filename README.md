# <p align="center">🚀 ModelMarket — Decentralized AI Marketplace</p>

<p align="center">
  <img src="banner.png" alt="ModelMarket Banner" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Blockchain-Polygon-8247E5?style=for-the-badge&logo=polygon&logoColor=white" alt="Polygon">
  <img src="https://img.shields.io/badge/AI-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI">
  <img src="https://img.shields.io/badge/Frontend-React-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React">
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="License">
</p>

---

## 🌟 Overview

**ModelMarket** is a next-generation, decentralized AI marketplace built on the Polygon blockchain. It empowers AI researchers and developers to monetize their architectures directly, while providing consumers with trustless, pay-per-use access to state-of-the-art models.

### 🛑 The Problem
Centralized AI platforms often create bottlenecks, high costs, and lack of transparency. Developers lose ownership of their models, and consumers are locked into specific ecosystems.

### ✅ Our Solution
ModelMarket leverages blockchain and IPFS to create a **sovereign AI economy**:
- **True Ownership**: Models are on-chain assets linked to your wallet.
- **Decentralized Storage**: Model metadata and weights are stored securely on IPFS.
- **Trustless Monetization**: Smart contracts automate revenue distribution without intermediaries.
- **Full Transparency**: Every inference and transaction is verifiable on the blockchain.

---

## 🛠️ Tech Stack

- **Blockchain**: Polygon Amoy Testnet, Solidity Smart Contracts.
- **Storage**: IPFS (Infura/Pinata).
- **Frontend**: React, Vite, Ethers.js, Framer Motion, Lucide Icons.
- **Orchestration**: Node.js, Express.js.
- **Inference Engine**: Python 3.10+, FastAPI, PyTorch.

---

## 🚀 Getting Started

### 📦 Prerequisites
- **Node.js** (v18+)
- **Python** (3.10+)
- **MetaMask** Browser Extension

### 🔧 Installation & Setup

#### 1. Smart Contract & Backend
```bash
cd server
npm install
```
Create a `.env` file:
```env
PORT=3000
RPC_URL=https://rpc-amoy.polygon.technology
CONTRACT_ADDRESS=your_contract_address
PRIVATE_KEY=your_private_key
FASTAPI_URL=http://localhost:8001
```
Start the orchestration server:
```bash
npm start
```

#### 2. Frontend Dashboard
```bash
cd frontend
npm install
npm run dev
```

#### 3. Inference Engine
```bash
cd inference
python -m venv venv
source venv/bin/activate  # On Windows: .\venv\Scripts\activate
pip install -r requirements.txt
python main.py
```

---

## 🏗️ Project Structure

```bash
├── blockchain/      # Smart contract deployment & configuration
├── contracts/        # Solidity source files
├── frontend/         # React-based user dashboard
├── inference/        # Python-based model execution layer
├── server/           # Node.js orchestration layer
└── test/             # Testing suites
```

---

## 🎯 MVP Features
- [x] **Model Registration**: Seamlessly upload models via IPFS.
- [x] **Global Marketplace**: Browse and discover AI models.
- [x] **Pay-per-Inference**: Pay only for what you use via smart contracts.
- [x] **Automated Revenue**: Instant payouts to creators.
- [x] **Web3 Auth**: Secure wallet-based authentication.

---

## 🤝 Contributing
Contributions are welcome! Please feel free to submit a Pull Request.

---

## 📜 License
Distributed under the MIT License. See `LICENSE` for more information.

<p align="center">
  Built with ❤️ by the Mavericks Team
</p>