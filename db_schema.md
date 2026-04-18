# ModelMarket — Database Schema

All tables are in **PostgreSQL**. This document covers the off-chain operational schema and explains the data separation strategy across PostgreSQL, blockchain, and IPFS.

---

## Data Separation Strategy

| Data | Stored Where | Why |
|---|---|---|
| Model ownership (owner wallet, modelId) | **Blockchain** | Trustless, immutable, verifiable by anyone |
| Payment amounts, escrow state | **Blockchain** | Requires trustless fund management |
| Model file + metadata JSON | **IPFS** | Decentralized, content-addressed, tamper-proof |
| Model display info (name, description, category) | **PostgreSQL** | Fast querying, search, filtering — mirrors IPFS metadata for speed |
| Inference job logs | **PostgreSQL** | Operational data, not trust-sensitive |
| User profiles | **PostgreSQL** | Convenience layer — wallet address is the identity anchor |
| Earnings history | **PostgreSQL** + **Blockchain** | DB for history/breakdown; chain for authoritative claimable balance |

> **Rule of thumb:** If losing the data would cause a trust dispute, it lives on-chain or IPFS. If losing it is merely inconvenient to operations, it lives in PostgreSQL.

---

## Tables

---

### `users`

Represents a wallet that has interacted with the platform. Created on first sign-in.

| Field | Type | Description |
|---|---|---|
| `id` | UUID (PK) | Internal identifier |
| `wallet_address` | VARCHAR(42) UNIQUE | Ethereum wallet address (lowercase, checksummed) |
| `display_name` | VARCHAR(100) NULL | Optional display name set by user |
| `bio` | TEXT NULL | Optional profile bio |
| `created_at` | TIMESTAMP | First seen timestamp |
| `last_seen_at` | TIMESTAMP | Last activity |

**Relationships:** One user can publish many models. One user can submit many inference requests.

**Notes:** The wallet address is the canonical identity. `id` is an internal convenience key. No passwords stored.

---

### `models`

Mirrors on-chain and IPFS model registration for fast querying and display.

| Field | Type | Description |
|---|---|---|
| `id` | UUID (PK) | Internal identifier |
| `on_chain_id` | INTEGER UNIQUE | modelId emitted by `ModelRegistry` smart contract |
| `owner_wallet` | VARCHAR(42) | Publisher's wallet address (FK to users.wallet_address) |
| `name` | VARCHAR(200) | Model display name |
| `description` | TEXT | Model description |
| `category` | VARCHAR(50) | e.g., NLP, Vision, Tabular |
| `ipfs_cid` | VARCHAR(100) | IPFS content identifier for model artifact + metadata |
| `price_wei` | NUMERIC(78) | Price per inference in wei (mirrored from on-chain) |
| `input_schema` | JSONB | JSON Schema for expected input format |
| `is_active` | BOOLEAN | Whether model accepts inference requests |
| `total_inferences` | INTEGER | Denormalized counter, updated on each completed job |
| `publish_tx_hash` | VARCHAR(66) | Transaction hash of on-chain registration |
| `created_at` | TIMESTAMP | Registration timestamp |
| `updated_at` | TIMESTAMP | Last metadata update |

**Relationships:** One model belongs to one user (owner). One model has many inference requests.

**Notes:** `price_wei` and `owner_wallet` are mirrored from on-chain. On mismatch, the blockchain is authoritative. `ipfs_cid` is the pointer to the full artifact — the file itself is never stored in the DB.

---

### `inference_requests`

Logs every inference job from payment to output delivery.

| Field | Type | Description |
|---|---|---|
| `id` | UUID (PK) | Internal request identifier (also used as `requestId` in API) |
| `model_id` | UUID (FK → models.id) | Which model was invoked |
| `user_wallet` | VARCHAR(42) | Requesting user's wallet (FK to users.wallet_address) |
| `status` | ENUM | `pending`, `processing`, `completed`, `failed`, `refunded` |
| `input_payload` | JSONB | The input data submitted by the user |
| `output_payload` | JSONB NULL | The inference result returned by FastAPI node |
| `payment_tx_hash` | VARCHAR(66) | On-chain payment transaction hash |
| `release_tx_hash` | VARCHAR(66) NULL | On-chain payment release transaction hash |
| `amount_wei` | NUMERIC(78) | Amount paid in wei |
| `latency_ms` | INTEGER NULL | Inference execution time in milliseconds |
| `error_message` | TEXT NULL | Error details if status is `failed` |
| `created_at` | TIMESTAMP | Request submission time |
| `completed_at` | TIMESTAMP NULL | When result was returned or failure recorded |

**Relationships:** Each request belongs to one model and one user.

**Notes:** `payment_tx_hash` is verified on-chain before the job enters `processing`. `output_payload` is stored here for retrieval — it is not stored on-chain (too expensive) or on IPFS (too slow for polling).

---

### `earnings`

Tracks per-model, per-period earnings for model owners. Used for the earnings dashboard.

| Field | Type | Description |
|---|---|---|
| `id` | UUID (PK) | Internal identifier |
| `owner_wallet` | VARCHAR(42) | Model owner's wallet |
| `model_id` | UUID (FK → models.id) | Which model generated this earning |
| `inference_request_id` | UUID (FK → inference_requests.id) | The specific job |
| `amount_wei` | NUMERIC(78) | Payment amount credited to owner |
| `release_tx_hash` | VARCHAR(66) | On-chain release transaction hash |
| `recorded_at` | TIMESTAMP | When the earning was recorded in DB |

**Relationships:** Each earnings record links to exactly one inference request and one model.

**Notes:** This table is an audit trail. The **authoritative claimable balance** is always read from `EarningsLedger.sol` on-chain. This table provides the historical breakdown and per-model analytics the smart contract cannot efficiently serve.

---

## Entity Relationships (Text Diagram)

```
users (wallet_address)
  │
  ├──< models (owner_wallet → users.wallet_address)
  │       │
  │       └──< inference_requests (model_id → models.id)
  │                   │
  │                   └──< earnings (inference_request_id → inference_requests.id)
  │
  └──< inference_requests (user_wallet → users.wallet_address)
```

---

## Indexes (Recommended for MVP)

```
models:              (owner_wallet), (category), (is_active), (created_at DESC)
inference_requests:  (model_id), (user_wallet), (status), (payment_tx_hash)
earnings:            (owner_wallet), (model_id), (recorded_at DESC)
```

---

## What Lives Where — Summary

```
┌─────────────────────────────────────────────────────────────────┐
│  BLOCKCHAIN (Polygon)                                           │
│  • Model ownership (wallet → modelId)                          │
│  • Price per inference                                          │
│  • Escrow state (funds held / released)                        │
│  • Claimable earnings balance per wallet                       │
├─────────────────────────────────────────────────────────────────┤
│  IPFS                                                           │
│  • Model binary / weights file                                  │
│  • Model metadata JSON (name, description, inputSchema, etc.)  │
├─────────────────────────────────────────────────────────────────┤
│  POSTGRESQL                                                     │
│  • User profiles                                               │
│  • Model display data (mirrored from IPFS for fast queries)    │
│  • Inference job logs (input, output, status, timing)          │
│  • Earnings audit trail (per-request breakdown)               │
└─────────────────────────────────────────────────────────────────┘
```