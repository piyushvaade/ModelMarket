const { ethers } = require('ethers');
const fs = require('fs');
const path = require('path');
const { contract, provider } = require('./contract');
const inferenceController = require('../controllers/inferenceController');
const modelController = require('../controllers/modelController');

const TX_DB_PATH = path.join(__dirname, '../data/transactions.json');

// Ensure DB file exists
if (!fs.existsSync(path.dirname(TX_DB_PATH))) fs.mkdirSync(path.dirname(TX_DB_PATH), { recursive: true });
if (!fs.existsSync(TX_DB_PATH)) fs.writeFileSync(TX_DB_PATH, JSON.stringify([], null, 2));

function saveTransaction(tx) {
    try {
        const data = fs.readFileSync(TX_DB_PATH, 'utf8');
        const txs = JSON.parse(data);
        if (txs.some(t => t.requestId === tx.requestId)) return;
        txs.push(tx);
        fs.writeFileSync(TX_DB_PATH, JSON.stringify(txs, null, 2));
    } catch (e) { console.error("Failed to save transaction", e); }
}

async function startEventListener() {
  console.log('Attempting to connect to blockchain...');
  
  try {
    // Wait for provider to be ready
    await provider.getNetwork();
    console.log('Connected to blockchain. Syncing historical models...');

    // 0. Sync Historical Models (Adaptive Chunking)
    const currentBlock = await provider.getBlockNumber();
    const totalBlocksToScan = 20000; // Scan last 20k blocks
    let startScan = currentBlock - totalBlocksToScan;
    if (startScan < 0) startScan = 0;

    const { fetchLogsAdaptive } = require('./logFetcher');
    
    // 1. Sync Historical Models
    try {
      const modelEvents = await fetchLogsAdaptive(contract, 'ModelPublished', startScan, currentBlock, {
        initialChunkSize: 500,
        maxRetries: 5
      });
      modelEvents.forEach(event => {
        const [modelId, owner, ipfsHash, price] = event.args;
        modelController.addModel({
          id: modelId.toString(),
          name: `Model ${modelId}`,
          owner: owner,
          ipfsHash: ipfsHash,
          price: ethers.formatEther(price),
          isActive: true,
          category: 'General',
          description: 'Historical on-chain model'
        });
      });
    } catch (e) { console.error("Model sync failed", e.message); }

    // 2. Sync Historical Settlements (Earnings)
    try {
      const settleEvents = await fetchLogsAdaptive(contract, 'InferenceSettled', startScan, currentBlock, {
        initialChunkSize: 500,
        maxRetries: 5
      });
      settleEvents.forEach(event => {
        const [requestId, developer, amount] = event.args;
        saveTransaction({
          requestId: requestId.toString(),
          developer,
          amount: ethers.formatEther(amount),
          type: 'earning',
          timestamp: new Date().toISOString()
        });
      });
    } catch (e) { console.error("Settlement sync failed", e.message); }

    // 2. Start Polling Loop for New Events
    console.log('Starting polling loop for real-time updates...');
    let lastProcessedBlock = currentBlock;

    async function poll() {
        try {
            const latestBlock = await provider.getBlockNumber();
            if (latestBlock > lastProcessedBlock) {
                const from = lastProcessedBlock + 1;
                const to = latestBlock;
                
                // Fetch new models
                const newModels = await fetchLogsAdaptive(contract, 'ModelPublished', from, to, { initialChunkSize: 500 });
                newModels.forEach(event => {
                    const [modelId, owner, ipfsHash, price] = event.args;
                    modelController.addModel({
                        id: modelId.toString(),
                        name: `Model ${modelId}`,
                        owner: owner,
                        ipfsHash: ipfsHash,
                        price: ethers.formatEther(price),
                        isActive: true,
                        category: 'General',
                        description: 'New model published on-chain'
                    });
                });

                // Fetch new settlements
                const newSettlements = await fetchLogsAdaptive(contract, 'InferenceSettled', from, to, { initialChunkSize: 500 });
                newSettlements.forEach(event => {
                    const [requestId, developer, amount] = event.args;
                    saveTransaction({
                        requestId: requestId.toString(),
                        developer,
                        amount: ethers.formatEther(amount),
                        type: 'earning',
                        timestamp: new Date().toISOString()
                    });
                });

                // Fetch new requests
                const newRequests = await fetchLogsAdaptive(contract, 'InferenceRequested', from, to, { initialChunkSize: 500 });
                for (const event of newRequests) {
                    const [requestId, modelId, userWallet, amount, input] = event.args;
                    console.log(`New Inference Request: ${requestId} (Model: ${modelId})`);
                    try {
                        await inferenceController.processInference(requestId.toString(), modelId.toString(), input);
                    } catch (e) { console.error("Request processing failed", e.message); }
                }

                lastProcessedBlock = to;
            }
        } catch (pollError) {
            console.error('[Polling] Error in loop:', pollError.message);
        }
        setTimeout(poll, 10000); // Poll every 10 seconds
    }

    poll();

  } catch (err) {
    console.error('Blockchain connection failed:', err.message);
    console.log('Retrying in 10 seconds...');
    setTimeout(startEventListener, 10000);
  }
}

module.exports = { startEventListener };
