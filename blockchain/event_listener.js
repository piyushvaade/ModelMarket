const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

dotenv.config();

// Configuration
const RPC_URL = process.env.AMOY_RPC_URL;
const ADDRESSES_PATH = path.join(process.cwd(), "deployed_addresses.json");
const BLOCK_STATE_PATH = path.join(process.cwd(), "last_block.json");

// Load ABIs (assumes they were exported by deploy script)
const MODEL_REGISTRY_ABI = JSON.parse(fs.readFileSync("./deployed_abis/ModelRegistry.json", "utf8"));
const PAYMENT_ESCROW_ABI = JSON.parse(fs.readFileSync("./deployed_abis/PaymentEscrow.json", "utf8"));

if (!fs.existsSync(ADDRESSES_PATH)) {
  console.error("❌ Error: deployed_addresses.json not found. Run deployment first.");
  process.exit(1);
}
const ADDRESSES = JSON.parse(fs.readFileSync(ADDRESSES_PATH, "utf8"));

// State Management (Deduplication & Sync)
let lastProcessedBlock = 0;
const processedTxs = new Set(); // In-memory deduplication (use Redis/DB in production)

function saveState(blockNumber) {
  lastProcessedBlock = blockNumber;
  fs.writeFileSync(BLOCK_STATE_PATH, JSON.stringify({ lastProcessedBlock }));
}

function loadState() {
  if (fs.existsSync(BLOCK_STATE_PATH)) {
    const data = JSON.parse(fs.readFileSync(BLOCK_STATE_PATH, "utf8"));
    lastProcessedBlock = data.lastProcessedBlock;
  }
}

async function syncMissedEvents(contract, eventName, fromBlock, toBlock) {
  console.log(`🔍 Syncing missed [${eventName}] events from block ${fromBlock} to ${toBlock}...`);
  const filter = contract.filters[eventName]();
  const events = await contract.queryFilter(filter, fromBlock, toBlock);
  
  for (const event of events) {
    handleEvent(eventName, event);
  }
}

function handleEvent(eventName, event) {
  const txHash = event.transactionHash;
  
  // Deduplication logic
  if (processedTxs.has(txHash)) return;
  processedTxs.add(txHash);

  const payload = {};
  // Extract arguments based on event type
  if (event.args) {
    event.fragment.inputs.forEach((input, index) => {
      payload[input.name] = event.args[index].toString();
    });
  }

  const structuredLog = {
    timestamp: new Date().toISOString(),
    event: eventName,
    block: event.blockNumber,
    txHash: txHash,
    data: payload
  };

  console.log(JSON.stringify(structuredLog, null, 2));
  
  // Persist state
  if (event.blockNumber > lastProcessedBlock) {
    saveState(event.blockNumber);
  }
}

async function startListener() {
  loadState();
  const provider = new ethers.JsonRpcProvider(RPC_URL);

  const modelRegistry = new ethers.Contract(ADDRESSES.ModelRegistry, MODEL_REGISTRY_ABI, provider);
  const paymentEscrow = new ethers.Contract(ADDRESSES.PaymentEscrow, PAYMENT_ESCROW_ABI, provider);

  const currentBlock = await provider.getBlockNumber();
  console.log(`🚀 Listener started. Current block: ${currentBlock}. Last processed: ${lastProcessedBlock}`);

  // 1. Initial Sync for missed events
  if (lastProcessedBlock > 0 && lastProcessedBlock < currentBlock) {
    await Promise.all([
      syncMissedEvents(modelRegistry, "ModelRegistered", lastProcessedBlock + 1, currentBlock),
      syncMissedEvents(paymentEscrow, "InferenceRequested", lastProcessedBlock + 1, currentBlock),
      syncMissedEvents(paymentEscrow, "InferenceSettled", lastProcessedBlock + 1, currentBlock)
    ]);
  } else if (lastProcessedBlock === 0) {
    saveState(currentBlock);
  }

  // 2. Real-time Listening
  const events = [
    { contract: modelRegistry, name: "ModelRegistered" },
    { contract: paymentEscrow, name: "InferenceRequested" },
    { contract: paymentEscrow, name: "InferenceSettled" }
  ];

  events.forEach(({ contract, name }) => {
    contract.on(name, (...args) => {
      const event = args[args.length - 1]; // The last argument is the event object
      handleEvent(name, event);
    });
  });

  console.log("📡 Listening for real-time events...");

  // 3. Reconnection & Error Handling
  provider.on("error", (error) => {
    console.error("🌐 Provider Error:", error.message);
    setTimeout(startListener, 5000); // Reconnect after 5 seconds
  });
}

// Handle unexpected process termination
process.on("unhandledRejection", (error) => {
  console.error("💥 Unhandled Rejection:", error.message);
  setTimeout(startListener, 5000);
});

startListener().catch(err => {
  console.error("🔥 Fatal Error:", err.message);
  setTimeout(startListener, 10000);
});
