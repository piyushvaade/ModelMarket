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
  "event ModelRegistered(uint256 modelId, address owner, string cid, uint256 price)",
  "event InferenceRequested(uint256 indexed requestId, uint256 indexed modelId, address indexed user, uint256 amount, string input)",
  "event InferenceSettled(uint256 indexed requestId, address indexed developer, uint256 amount)",
  "event NodeRewarded(uint256 indexed requestId, address indexed node, uint256 amount)"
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

        if (event.name === 'ModelRegistered') {
            const [modelId, owner, cid, price] = event.args;
            const formattedPrice = ethers.formatEther(price);

            let name = `Model ${modelId}`;
            let description = 'On-chain model architecture';
            let category = 'General';
            
            // Real IPFS Retrieval via public gateway
            if (cid && (cid.startsWith('Qm') || cid.startsWith('bafy'))) {
                try {
                    console.log(`[Sync] Fetching metadata from IPFS for CID: ${cid}...`);
                    // Use a reliable public gateway (ipfs.io or dweb.link)
                    // --- DECRYPTION LAYER (Privacy + Problem Statement Compliance) ---
                    const SECRET_KEY = "MODEL_MARKET_SECRET_KEY";
                    const decryptMetadata = (base64Str) => {
                        const text = Buffer.from(base64Str, 'base64').toString('binary');
                        let result = "";
                        for (let i = 0; i < text.length; i++) {
                            result += String.fromCharCode(text.charCodeAt(i) ^ SECRET_KEY.charCodeAt(i % SECRET_KEY.length));
                        }
                        return JSON.parse(result);
                    };

                    const response = await axios.get(`https://ipfs.io/ipfs/${cid}`, { timeout: 10000 });
                    if (response.data && response.data.encryptedData) {
                        const decrypted = decryptMetadata(response.data.encryptedData);
                        name = decrypted.name || name;
                        description = decrypted.description || description;
                        category = decrypted.category || category;
                        console.log(`[Sync] Successfully decrypted and retrieved IPFS metadata for ${name}`);
                    } else if (response.data) {
                        // Fallback for unencrypted files
                        name = response.data.name || name;
                        description = response.data.description || description;
                        category = response.data.category || category;
                        console.log(`[Sync] Successfully retrieved unencrypted IPFS metadata for ${name}`);
                    }
                } catch (e) { 
                    console.error(`[Sync] Failed to fetch or decrypt IPFS metadata for CID ${cid}:`, e.message); 
                }
            } else if (cid.startsWith('{')) {
                // Fallback for legacy mock JSON hashes during demo transition
                try {
                    const metadata = JSON.parse(cid);
                    name = metadata.name || name;
                    description = metadata.description || description;
                    category = metadata.category || category;
                } catch (e) { console.error("Failed to parse mock IPFS metadata"); }
            }

            let ownersArray = [owner];
            let sharesArray = [100];
            
            try {
                const { contract } = require('./contract');
                const ownershipData = await contract.getOwnershipData(modelId);
                if (ownershipData && ownershipData.owners && ownershipData.owners.length > 0) {
                    ownersArray = ownershipData.owners;
                    sharesArray = ownershipData.shares.map(s => Number(s));
                }
            } catch (e) {
                console.error(`[Sync] Failed to fetch ownership data for model ${modelId}:`, e.message);
            }

            modelController.addModel({
                id: modelId.toString(),
                name: name,
                owner: owner,
                owners: ownersArray,
                shares: sharesArray,
                ipfsHash: cid,
                price: formattedPrice || "0",
                isActive: true,
                category: category,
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
        } else if (event.name === 'NodeRewarded') {
            const [requestId, node, amount] = event.args;
            saveTransaction({
                requestId: requestId.toString(),
                node: node,
                amount: ethers.formatEther(amount),
                type: 'node_reward',
                timestamp: new Date().toISOString()
            });
            console.log(`[Tokenomics] Node ${node} rewarded ${ethers.formatEther(amount)} MATIC for inference`);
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
                    iface.getEvent("InferenceSettled").topicHash,
                    iface.getEvent("NodeRewarded").topicHash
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
