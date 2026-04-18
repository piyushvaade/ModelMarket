# ModelMarket — Architecture Blueprint

---

## 1. System Components

### Smart Contracts (On-Chain)
**ModelRegistry.sol**
Stores model ownership records. Every published model gets a unique on-chain ID, linked to its IPFS content hash and the publisher's wallet address. Acts as the source of truth for who owns what.

**PaymentEscrow.sol**
Handles inference payments. Users deposit funds per request; the contract releases payment to the model owner after a successful inference result is acknowledged. Includes a timeout-based refund mechanism.

**EarningsLedger.sol** *(optional for MVP — can be merged into PaymentEscrow)*
Tracks cumulative earnings per wallet. Allows model owners to query and withdraw their balance.

---

### Backend Services (Off-Chain — Centralized for MVP)

**Node.js API Gateway**
The single entry point for the frontend. Responsibilities:
- Receives model publish/list/detail requests
- Relays inference jobs to the FastAPI inference node
- Reads on-chain state via ethers.js (model ownership, earnings)
- Writes job metadata to the off-chain database

**FastAPI Inference Node**
Receives inference requests from the API Gateway. Responsibilities:
- Fetches the model artifact from IPFS using its CID
- Loads and runs the model (TensorFlow/PyTorch)
- Returns the output to the API Gateway
- Stateless: each request fetches and unloads the model (MVP simplicity)

---

### Storage

**IPFS (Decentralized)**
Stores model files, model metadata JSON (name, description, version, input schema). Content is addressed by hash (CID), making tampering impossible. Uses Pinata or Web3.Storage for free pinning.

**PostgreSQL (Centralized)**
Stores operational data: user profiles, inference job logs, request/response metadata, earnings cache. Acts as the fast query layer for the frontend. Does not store anything that requires trustlessness.

---

### Frontend (React.js)

Single-page application. Responsibilities:
- Wallet connection via MetaMask
- Model browsing and search UI
- Model publish flow (upload to IPFS → register on-chain)
- Inference request flow (pay via smart contract → display result)
- Earnings dashboard for model owners

---

## 2. Architecture Overview

### On-Chain vs Off-Chain

| Concern | Location | Reason |
|---|---|---|
| Model ownership | On-chain | Must be trustless and permanent |
| Payment escrow | On-chain | Requires trustless fund release |
| Model files | IPFS | Decentralized, content-addressed |
| Inference execution | Off-chain | Computationally infeasible on-chain |
| Job logs / metadata | Off-chain DB | Speed, cost, queryability |
| User profiles | Off-chain DB | Not trust-sensitive |

### Centralized vs Decentralized

| Component | Centralized? | Why |
|---|---|---|
| Smart contracts | No | Ethereum/Polygon |
| Model storage | No | IPFS |
| API Gateway | Yes (MVP) | Required for hackathon speed; can be replaced with a decentralized router post-MVP |
| Inference nodes | Yes (MVP) | Running a decentralized compute network is out of scope; single trusted node for MVP |
| Database | Yes | Operational convenience; no trust-sensitive data stored here |

> **Design principle:** Anything that requires trust is on-chain. Everything else is off-chain for speed and cost efficiency. The MVP is honest about its centralized components rather than pretending to be fully decentralized.

---

## 3. Data Flow (End-to-End)

### Flow A — Model Upload

```
Developer (MetaMask) 
  → Frontend: fills publish form (name, description, model file)
  → Frontend: uploads model file + metadata JSON to IPFS via Pinata API
  → IPFS returns: CID (content hash)
  → Frontend: calls ModelRegistry.sol → registerModel(CID, price, wallet)
  → Smart contract: emits ModelRegistered event, assigns modelId
  → Node.js API: listens to event, writes model record to PostgreSQL
  → Frontend: confirms publication to developer
```

### Flow B — Model Discovery

```
User 
  → Frontend: opens marketplace
  → Frontend: calls GET /api/models (Node.js API)
  → Node.js API: queries PostgreSQL for model list
  → Node.js API: optionally enriches with on-chain price/ownership via ethers.js
  → Frontend: renders model cards
  → User: clicks model → GET /api/models/:id
  → Node.js API: fetches metadata JSON from IPFS via CID
  → Frontend: renders full model detail page
```

### Flow C — Payment + Inference

```
User 
  → Frontend: clicks "Run Inference", enters input data
  → Frontend: calls PaymentEscrow.sol → depositAndRequest(modelId, amount)
  → Smart contract: holds funds, emits InferenceRequested(requestId, modelId, userWallet)
  → Node.js API: detects event via ethers.js listener
  → Node.js API: fetches model CID from ModelRegistry
  → Node.js API: POST /infer to FastAPI node (payload: CID + user input)
  → FastAPI node: fetches model artifact from IPFS
  → FastAPI node: runs inference, returns output JSON
  → Node.js API: stores result in PostgreSQL (requestId → output)
  → Node.js API: calls PaymentEscrow.sol → releasePayment(requestId)
  → Smart contract: transfers funds to model owner wallet
  → Frontend: polls GET /api/requests/:id → receives output
  → Frontend: displays inference result to user
```

### Flow D — Earnings Withdrawal

```
Model Owner 
  → Frontend: opens earnings dashboard
  → Frontend: calls GET /api/earnings/:wallet (reads from on-chain via Node.js)
  → Frontend: displays claimable balance
  → Owner: clicks "Withdraw"
  → Frontend: calls EarningsLedger.sol → withdraw()
  → Smart contract: transfers ETH/MATIC to owner wallet
  → MetaMask: confirms transaction
```

---

## 4. Scalability Considerations

### What Breaks First

**Inference Node** — A single FastAPI node is the most obvious bottleneck. Loading a new model from IPFS per request adds cold-start latency. Under concurrent load, it queues or drops requests.

**IPFS Fetch Latency** — Fetching large model files from IPFS on every inference request is slow. A local model cache on the inference node solves this for popular models.

**Blockchain Event Listener** — A single ethers.js listener in the Node.js API is not fault-tolerant. If it crashes, payments may go unacknowledged.

**PostgreSQL** — Adequate for MVP. Will need indexing and connection pooling at scale.

### Post-MVP Evolution Path

| Stage | Change |
|---|---|
| V1.1 | Add inference node model cache (LRU by modelId) |
| V1.2 | Horizontally scale FastAPI nodes behind a load balancer |
| V1.3 | Replace single event listener with The Graph protocol for on-chain indexing |
| V2.0 | Introduce a decentralized inference network (nodes stake tokens to participate) |
| V2.1 | Add reputation/rating system for models on-chain |
| V2.2 | Migrate API Gateway to a serverless or decentralized equivalent |
| V3.0 | ZK-proof of inference for verifiable compute (post-hackathon research track) |