# Full Blockchain Layer Validation

This document provides a comprehensive trace of the marketplace lifecycle and a tactical guide for debugging the end-to-end integration.

## 1. Step-by-Step Execution Log

| Step | Action | Actor | Output/Event | Verification |
| :--- | :--- | :--- | :--- | :--- |
| **1** | `registerModel` | Developer | `ModelRegistered` | Check [PolygonScan](https://amoy.polygonscan.com/) for Event Log. |
| **2** | `depositAndRequest`| User | `InferenceRequested`| Confirm MATIC is held in `PaymentEscrow` contract. |
| **3** | Event Detection | Backend | Structured JSON Log | Verify `event_listener.js` captures the `requestId`. |
| **4** | Inference (Mock) | AI Worker | Task Completed | Backend processes the model request using the `ipfsCID`. |
| **5** | `releasePayment` | Admin/DAO | `InferenceSettled` | Verify MATIC balance transfer to Developer's wallet. |

## 2. Failure Scenarios & Analysis

### Scenario A: "Stuck" Transaction
- **Symptom**: Transaction is "Pending" for several minutes.
- **Cause**: Gas price spiked after submission.
- **Fix**: Use the "Speed Up" feature in MetaMask or implement a `replacement transaction` with a higher `maxPriorityFeePerGas`.

### Scenario B: RPC Connection Timeout
- **Symptom**: Backend listener stops logging events.
- **Cause**: Infura/Alchemy rate limits reached or network outage.
- **Fix**: Check `event_listener.js` logs for "Provider Error". The script will automatically attempt a reconnect after 5 seconds.

### Scenario C: Event Desync
- **Symptom**: Backend processed `InferenceSettled` but not `InferenceRequested`.
- **Cause**: Race condition or missed block during listener downtime.
- **Fix**: Restart the listener. The **Historical Sync** logic will automatically scan missed blocks to recover the state.

## 3. Tactical Debug Checklist

### Wallet Layer (MetaMask)
- [ ] Is the network set to **Polygon Amoy (80002)**?
- [ ] Does the account have enough **MATIC** for gas?
- [ ] Is there a pending transaction blocking the queue? (Reset account if needed).

### Contract Layer (Solidity)
- [ ] Is the contract address in `deployed_addresses.json` correct?
- [ ] Are the function requirements met? (e.g., `msg.value > 0` for deposits).
- [ ] Is the contract verified? (Check for the green checkmark on PolygonScan).

### Backend Layer (Node.js)
- [ ] Is `AMOY_RPC_URL` valid and active?
- [ ] Does `last_block.json` contain the correct starting block?
- [ ] Are the ABIs in `deployed_abis/` up to date with the deployed contracts?

## 4. Success Condition
The layer is considered validated when:
1.  A MetaMask transaction triggers a contract state change.
2.  The contract emits a decodable event.
3.  The backend listener captures and logs the event data within **5-10 seconds** of block confirmation.
