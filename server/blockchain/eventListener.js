const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');
const { getProvider } = require('./provider');
const { fetchLogsAdaptive } = require('./logFetcher');
const modelController = require('../controllers/modelController');
const inferenceController = require('../controllers/inferenceController');

const STATE_FILE = path.join(__dirname, '../data/last_synced_block.json');
const TX_DB_PATH = path.join(__dirname, '../data/transactions.json');

// Ensure data directory exists
if (!fs.existsSync(path.dirname(STATE_FILE))) fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });

const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;
const ABI = [
  "event ModelRegistered(uint256 modelId, string cid, address owner)",
  "event InferenceRequested(uint256 requestId, uint256 modelId, address user, uint256 amount, string input)",
  "event InferenceSettled(uint256 requestId, address developer, uint256 amount)"
];

const iface = new ethers.Interface(ABI);

function saveState(block) {
    fs.writeFileSync(STATE_FILE, JSON.stringify({ lastBlock: block }, null, 2));
}

function loadState() {
    if (fs.existsSync(STATE_FILE)) {
        return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')).lastBlock;
    }
    return null;
}

function saveTransaction(tx) {
    try {
        if (!fs.existsSync(TX_DB_PATH)) fs.writeFileSync(TX_DB_PATH, JSON.stringify([], null, 2));
        const txs = JSON.parse(fs.readFileSync(TX_DB_PATH, 'utf8'));
        if (txs.some(t => t.requestId === tx.requestId)) return;
        txs.push(tx);
        fs.writeFileSync(TX_DB_PATH, JSON.stringify(txs, null, 2));
    } catch (e) { console.error("[Sync] Failed to save tx:", e.message); }
}

async function handleEvent(log) {
    try {
        const event = iface.parseLog(log);
        if (!event) return;

        console.log(`[Sync] Processing ${event.name}...`);

        if (event.name === 'ModelRegistered' || event.name === 'ModelPublished') {
            // Support both old and new events during the transition
            let modelId, owner, cid, price;
            if (event.name === 'ModelRegistered') {
                [modelId, cid, owner] = event.args;
                price = "0"; // Price is no longer in the event, fetch later if needed or default
            } else {
                [modelId, owner, cid, price] = event.args;
                price = ethers.formatEther(price);
            }

            // In a real IPFS scenario, we would fetch(https://ipfs.io/ipfs/${cid})
            // For MVP, we parse the CID string if it contains mock JSON, or use fallbacks
            let name = `Model ${modelId}`;
            let description = 'On-chain model architecture';
            
            if (cid.startsWith('{')) {
                try {
                    const metadata = JSON.parse(cid);
                    name = metadata.name || name;
                    description = metadata.description || description;
                } catch (e) { console.error("Failed to parse mock IPFS metadata"); }
            }

            modelController.addModel({
                id: modelId.toString(),
                name: name,
                owner: owner,
                ipfsHash: cid,
                price: price || "0",
                isActive: true,
                category: 'General',
                description: description
            });
        } else if (event.name === 'InferenceSettled') {
            const [requestId, developer, amount] = event.args;
            saveTransaction({
                requestId: requestId.toString(),
                developer,
                amount: ethers.formatEther(amount),
                type: 'earning',
                timestamp: new Date().toISOString()
            });
        } else if (event.name === 'InferenceRequested') {
            const [requestId, modelId, user, amount, input] = event.args;
            await inferenceController.processInference(requestId.toString(), modelId.toString(), input);
        }
    } catch (e) {
        console.error(`[Sync] Error decoding log:`, e.message);
    }
}

async function startSync() {
    const provider = getProvider();
    
    try {
        const currentBlock = await provider.getBlockNumber();
        let lastBlock = loadState() || (currentBlock - 10000); // Default to last 10k blocks if no state
        
        console.log(`[Sync] Resuming from block ${lastBlock}. Current height: ${currentBlock}`);

        const filter = { 
            address: CONTRACT_ADDRESS,
            topics: [
                [
                    iface.getEvent("ModelRegistered").topicHash,
                    iface.getEvent("InferenceRequested").topicHash,
                    iface.getEvent("InferenceSettled").topicHash
                ]
            ]
        };

        // 1. Historical Sync
        if (lastBlock < currentBlock) {
            const logs = await fetchLogsAdaptive(provider, filter, {
                fromBlock: lastBlock + 1,
                toBlock: currentBlock,
                initialChunkSize: 1000
            });

            for (const log of logs) {
                await handleEvent(log);
            }
            saveState(currentBlock);
            lastBlock = currentBlock;
        }

        // 2. Real-time Subscription or Polling
        if (provider instanceof ethers.WebSocketProvider) {
            console.log("[Sync] Using real-time WebSocket subscription.");
            provider.on(filter, async (log) => {
                await handleEvent(log);
                saveState(log.blockNumber);
            });
        } else {
            console.log("[Sync] Using HTTP Polling strategy (Every 15s).");
            setInterval(async () => {
                try {
                    const latest = await provider.getBlockNumber();
                    const stateBlock = loadState();
                    if (latest > stateBlock) {
                        const newLogs = await fetchLogsAdaptive(provider, filter, {
                            fromBlock: stateBlock + 1,
                            toBlock: latest,
                            initialChunkSize: 500
                        });
                        for (const log of newLogs) {
                            await handleEvent(log);
                        }
                        saveState(latest);
                    }
                } catch (e) { console.error("[Sync] Polling error:", e.message); }
            }, 15000);
        }

    } catch (error) {
        console.error("[Sync] Critical sync error:", error.message);
        setTimeout(startSync, 10000);
    }
}

module.exports = { startSync };
