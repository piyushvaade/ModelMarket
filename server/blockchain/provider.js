const { ethers } = require('ethers');
require('dotenv').config();

function getProvider() {
    const rpcUrl = process.env.RPC_URL;
    if (!rpcUrl) throw new Error("RPC_URL is not defined in .env");

    if (rpcUrl.startsWith('ws')) {
        console.log("[Provider] Initializing WebSocket Provider...");
        const provider = new ethers.WebSocketProvider(rpcUrl);
        
        provider.on('error', (e) => {
            console.error("[Provider] WebSocket Error:", e);
        });

        return provider;
    } else {
        console.log("[Provider] Initializing HTTP JSON-RPC Provider...");
        return new ethers.JsonRpcProvider(rpcUrl);
    }
}

module.exports = { getProvider };
