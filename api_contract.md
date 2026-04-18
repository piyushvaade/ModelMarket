# ModelMarket — API Contract

All endpoints are served by the **Node.js API Gateway**.  
Base URL: `https://api.modelmarket.io/api` (or `http://localhost:3001/api` locally)  
All requests and responses use `Content-Type: application/json`.  
Wallet identity is passed as a signed header or JWT derived from MetaMask signature.

---

## Authentication

All write endpoints require the header:
```
X-Wallet-Address: 0xABCD...1234
X-Wallet-Signature: <signed nonce>
```
The Node.js API verifies the signature off-chain (ethers.js `verifyMessage`). No passwords. No accounts.

---

## API Endpoints

---

### 1. Publish a Model

**POST** `/models`

**Purpose:** Registers a new model in the system after the developer has uploaded the model file to IPFS and registered ownership on-chain.

**Request:**
```json
{
  "name": "SentimentClassifier-v1",
  "description": "Classifies text sentiment as positive, negative, or neutral.",
  "category": "NLP",
  "ipfsCid": "QmXyz...abc",
  "ownerWallet": "0xABCD...1234",
  "priceWei": "5000000000000000",
  "inputSchema": {
    "type": "object",
    "properties": {
      "text": { "type": "string" }
    }
  },
  "txHash": "0xTRANSACTION_HASH"
}
```

**Response:**
```json
{
  "success": true,
  "modelId": "model_uuid_here",
  "onChainId": 42,
  "ipfsCid": "QmXyz...abc",
  "createdAt": "2024-01-15T10:30:00Z"
}
```

**Smart Contract Interaction:** Verifies `txHash` confirms a valid `ModelRegistry.registerModel()` call on-chain before persisting to DB.

---

### 2. List Models

**GET** `/models`

**Purpose:** Returns a paginated list of all published models for the marketplace browsing page.

**Query Parameters:**
```
?page=1
&limit=20
&category=NLP
&sort=newest|popular|price_asc|price_desc
&search=sentiment
```

**Response:**
```json
{
  "models": [
    {
      "modelId": "model_uuid_here",
      "onChainId": 42,
      "name": "SentimentClassifier-v1",
      "description": "Classifies text sentiment...",
      "category": "NLP",
      "ownerWallet": "0xABCD...1234",
      "priceWei": "5000000000000000",
      "priceEth": "0.005",
      "totalInferences": 312,
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 87
  }
}
```

**Notes:** Data served from PostgreSQL. Price is cached from on-chain and periodically refreshed.

---

### 3. Get Model Details

**GET** `/models/:modelId`

**Purpose:** Returns full details for a single model, including IPFS metadata and on-chain state.

**Response:**
```json
{
  "modelId": "model_uuid_here",
  "onChainId": 42,
  "name": "SentimentClassifier-v1",
  "description": "Classifies text sentiment as positive, negative, or neutral.",
  "category": "NLP",
  "ipfsCid": "QmXyz...abc",
  "ipfsMetadataUrl": "https://ipfs.io/ipfs/QmXyz...abc/metadata.json",
  "ownerWallet": "0xABCD...1234",
  "priceWei": "5000000000000000",
  "priceEth": "0.005",
  "inputSchema": {
    "type": "object",
    "properties": {
      "text": { "type": "string" }
    }
  },
  "totalInferences": 312,
  "averageLatencyMs": 840,
  "createdAt": "2024-01-15T10:30:00Z"
}
```

**Notes:** Fetches live model metadata JSON from IPFS via CID. On-chain ownership and price verified via ethers.js call to `ModelRegistry`.

---

### 4. Submit Inference Request

**POST** `/inference`

**Purpose:** Triggers an inference job after the user has paid on-chain. The API verifies the payment transaction, forwards the job to the FastAPI inference node, and returns a requestId for polling.

**Request:**
```json
{
  "modelId": "model_uuid_here",
  "userWallet": "0xUSER...5678",
  "input": {
    "text": "This product is absolutely amazing!"
  },
  "txHash": "0xPAYMENT_TRANSACTION_HASH"
}
```

**Response (202 Accepted):**
```json
{
  "requestId": "req_uuid_here",
  "status": "pending",
  "estimatedLatencyMs": 1200,
  "pollUrl": "/api/inference/req_uuid_here"
}
```

**Smart Contract Interaction:** Verifies `txHash` is a confirmed `PaymentEscrow.depositAndRequest()` call for the correct `modelId` and `amount` before accepting the job.

**FastAPI Interaction:** Upon verification, Node.js POSTs the job to `http://inference-node:8000/infer` with `{ cid, input }`. After receiving the result, Node.js calls `PaymentEscrow.releasePayment(requestId)` on-chain.

---

### 5. Poll Inference Result

**GET** `/inference/:requestId`

**Purpose:** Allows the frontend to poll for inference output after submission.

**Response (pending):**
```json
{
  "requestId": "req_uuid_here",
  "status": "pending"
}
```

**Response (completed):**
```json
{
  "requestId": "req_uuid_here",
  "status": "completed",
  "modelId": "model_uuid_here",
  "output": {
    "label": "positive",
    "confidence": 0.94
  },
  "latencyMs": 823,
  "completedAt": "2024-01-15T10:32:01Z"
}
```

**Response (failed):**
```json
{
  "requestId": "req_uuid_here",
  "status": "failed",
  "error": "Model load timeout",
  "refundInitiated": true
}
```

---

### 6. Get Earnings

**GET** `/earnings/:wallet`

**Purpose:** Returns the cumulative earnings and per-model breakdown for a model owner's wallet.

**Response:**
```json
{
  "wallet": "0xABCD...1234",
  "totalEarningsWei": "82500000000000000",
  "totalEarningsEth": "0.0825",
  "claimableWei": "45000000000000000",
  "claimableEth": "0.045",
  "breakdown": [
    {
      "modelId": "model_uuid_here",
      "modelName": "SentimentClassifier-v1",
      "totalInferences": 312,
      "earningsWei": "82500000000000000",
      "earningsEth": "0.0825"
    }
  ]
}
```

**Smart Contract Interaction:** Calls `EarningsLedger.getBalance(wallet)` on-chain for the claimable figure. Historical totals are served from PostgreSQL for speed.

---

## Internal Service Interaction Map

```
Frontend
  ↕ REST JSON
Node.js API Gateway
  ├── ethers.js ──────────────→ Polygon/Ethereum (read/write smart contracts)
  ├── PostgreSQL client ──────→ PostgreSQL DB (model records, job logs)
  ├── Pinata/IPFS client ─────→ IPFS (fetch metadata by CID)
  └── HTTP POST ──────────────→ FastAPI Inference Node (:8000/infer)
```

---

## FastAPI Internal Endpoint (not public)

**POST** `http://inference-node:8000/infer`

Called only by the Node.js API Gateway. Not exposed externally.

**Request:**
```json
{
  "requestId": "req_uuid_here",
  "cid": "QmXyz...abc",
  "input": { "text": "This product is amazing!" }
}
```

**Response:**
```json
{
  "requestId": "req_uuid_here",
  "output": { "label": "positive", "confidence": 0.94 },
  "latencyMs": 823
}
```