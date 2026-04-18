# Smart Contract Interfaces

This document defines the ABI structures, event signatures, and function specifications for the `ModelRegistry` and `PaymentEscrow` contracts.

## 1. ModelRegistry Interface

### Function Descriptions
- **`registerModel(string ipfsCID, uint256 price)`**:
  - **Description**: Registers a new AI model in the marketplace.
  - **Inputs**:
    - `ipfsCID`: The IPFS Content Identifier for the model metadata.
    - `price`: The price in MATIC (or wei) for using the model.
  - **Outputs**: None.
  - **Access**: Public.

### Event Definitions
- **`ModelRegistered(uint256 modelId, address owner, string cid, uint256 price)`**:
  - **Signature**: `ModelRegistered(uint256 indexed modelId, address indexed owner, string cid, uint256 price)`
  - **Description**: Emitted when a new model is successfully registered.

### ABI JSON
```json
[
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true, "internalType": "uint256", "name": "modelId", "type": "uint256" },
      { "indexed": true, "internalType": "address", "name": "owner", "type": "address" },
      { "indexed": false, "internalType": "string", "name": "cid", "type": "string" },
      { "indexed": false, "internalType": "uint256", "name": "price", "type": "uint256" }
    ],
    "name": "ModelRegistered",
    "type": "event"
  },
  {
    "inputs": [
      { "internalType": "string", "name": "ipfsCID", "type": "string" },
      { "internalType": "uint256", "name": "price", "type": "uint256" }
    ],
    "name": "registerModel",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  }
]
```

---

## 2. PaymentEscrow Interface

### Function Descriptions
- **`depositAndRequest(uint256 modelId)`**:
  - **Description**: Deposits payment and requests an inference task from a specific model.
  - **Inputs**:
    - `modelId`: The ID of the model being requested.
  - **State Mutability**: `payable` (requires MATIC to be sent).
  - **Outputs**: None.

- **`releasePayment(uint256 requestId)`**:
  - **Description**: Releases the escrowed payment to the model owner after successful inference.
  - **Inputs**:
    - `requestId`: The ID of the specific inference request.
  - **Outputs**: None.

### Event Definitions
- **`InferenceRequested(uint256 requestId, uint256 modelId, address user)`**:
  - **Signature**: `InferenceRequested(uint256 indexed requestId, uint256 indexed modelId, address indexed user)`
  - **Description**: Emitted when a user initiates a request and deposits payment.

- **`InferenceSettled(uint256 requestId, uint256 modelId, address owner)`**:
  - **Signature**: `InferenceSettled(uint256 indexed requestId, uint256 indexed modelId, address indexed owner)`
  - **Description**: Emitted when payment is released to the model owner.

### ABI JSON
```json
[
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true, "internalType": "uint256", "name": "requestId", "type": "uint256" },
      { "indexed": true, "internalType": "uint256", "name": "modelId", "type": "uint256" },
      { "indexed": true, "internalType": "address", "name": "user", "type": "address" }
    ],
    "name": "InferenceRequested",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true, "internalType": "uint256", "name": "requestId", "type": "uint256" },
      { "indexed": true, "internalType": "uint256", "name": "modelId", "type": "uint256" },
      { "indexed": true, "internalType": "address", "name": "owner", "type": "address" }
    ],
    "name": "InferenceSettled",
    "type": "event"
  },
  {
    "inputs": [
      { "internalType": "uint256", "name": "modelId", "type": "uint256" }
    ],
    "name": "depositAndRequest",
    "outputs": [],
    "stateMutability": "payable",
    "type": "function"
  },
  {
    "inputs": [
      { "internalType": "uint256", "name": "requestId", "type": "uint256" }
    ],
    "name": "releasePayment",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  }
]
```

---

## 3. Backend Integration (Node.js)

To listen to these events from a Node.js backend using `ethers.js`, you can use the following approach:

### Setup
```javascript
import { ethers } from "ethers";
import ModelRegistryABI from "./abis/ModelRegistry.json";
import PaymentEscrowABI from "./abis/PaymentEscrow.json";

const provider = new ethers.JsonRpcProvider(process.env.AMOY_RPC_URL);

const modelRegistry = new ethers.Contract(
  process.env.MODEL_REGISTRY_ADDRESS,
  ModelRegistryABI,
  provider
);

const paymentEscrow = new ethers.Contract(
  process.env.PAYMENT_ESCROW_ADDRESS,
  PaymentEscrowABI,
  provider
);
```

### Listening to Events
```javascript
// Listen for model registrations
modelRegistry.on("ModelRegistered", (modelId, owner, cid, price, event) => {
  console.log(`New Model Registered: ${modelId}`);
  // Update database, trigger notifications, etc.
});

// Listen for inference requests
paymentEscrow.on("InferenceRequested", (requestId, modelId, user, event) => {
  console.log(`Inference Requested: ${requestId} for model ${modelId}`);
  // Trigger AI worker or update task status in DB
});

// Listen for settlements
paymentEscrow.on("InferenceSettled", (requestId, modelId, owner, event) => {
  console.log(`Payment Released for Request: ${requestId}`);
  // Mark task as completed in DB
});
```
