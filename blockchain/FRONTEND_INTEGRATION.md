# Frontend Wallet Integration Guide

This guide outlines how to integrate MetaMask with the decentralized AI marketplace on Polygon Amoy.

## 1. Connection & Network Flow

### Connection Logic
Users must connect their wallet before interacting with the contracts.
```javascript
const connectWallet = async () => {
  if (typeof window.ethereum !== 'undefined') {
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      return accounts[0];
    } catch (error) {
      console.error("User rejected connection", error);
    }
  } else {
    alert("Please install MetaMask!");
  }
};
```

### Network Validation (Chain ID: 80002)
Always check if the user is on the correct network before allowing transactions.
```javascript
const AMOY_CHAIN_ID = '0x13882'; // 80002 in hex

const checkNetwork = async () => {
  const chainId = await window.ethereum.request({ method: 'eth_chainId' });
  if (chainId !== AMOY_CHAIN_ID) {
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: AMOY_CHAIN_ID }],
      });
    } catch (switchError) {
      // If the chain hasn't been added to MetaMask
      if (switchError.code === 4902) {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: AMOY_CHAIN_ID,
            chainName: 'Polygon Amoy Testnet',
            nativeCurrency: { name: 'MATIC', symbol: 'MATIC', decimals: 18 },
            rpcUrls: ['https://rpc-amoy.polygon.technology/'],
            blockExplorerUrls: ['https://amoy.polygonscan.com/'],
          }],
        });
      }
    }
  }
};
```

## 2. Transaction Interaction

### Gas Estimation
Always estimate gas to provide a smooth UX and catch errors before the wallet popup.
```javascript
const registerModelWithGas = async (ipfsCID, price) => {
  const gasEstimate = await modelRegistryContract.registerModel.estimateGas(ipfsCID, price);
  return await modelRegistryContract.registerModel(ipfsCID, price, {
    gasLimit: (gasEstimate * 120n) / 100n, // Add 20% buffer
  });
};
```

### Transaction States
1. **Pending**: Show a loader while the wallet is waiting for user confirmation.
2. **Broadcasting**: Show "Transaction submitted, waiting for confirmation".
3. **Success**: Show "Success!" and the transaction hash linked to PolygonScan.

## 3. Common Errors and Fixes

| Error | Cause | Fix / User Message |
| :--- | :--- | :--- |
| **User Rejected** (4001) | User clicked 'Cancel' in MetaMask. | "Transaction cancelled by user." |
| **Wrong Network** | User is on Mainnet or other Testnet. | Trigger `wallet_switchEthereumChain` logic. |
| **Insufficient Gas** | User has 0 or low MATIC balance. | "Insufficient MATIC for gas fees. Please use the Amoy Faucet." |
| **Internal JSON-RPC error** | Contract requirement failed (e.g., price was 0). | "Transaction failed: Check your inputs and try again." |

## 4. UX Best Practices
- **Persistent Connection**: Listen for `accountsChanged` and `chainChanged` events to update the UI automatically.
- **Loading Indicators**: Disable "Submit" buttons immediately after a click to prevent double-spending.
- **Link to Explorer**: Always provide a link to [PolygonScan](https://amoy.polygonscan.com/) for every submitted transaction.
