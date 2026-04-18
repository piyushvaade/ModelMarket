const { ethers } = require('ethers');

const ABI = [
  "event InferenceRequested(uint256 indexed requestId, uint256 indexed modelId, address indexed userWallet, string input)",
  "function settleInference(uint256 requestId, string output, string signature) external",
  "function getModel(uint256 modelId) external view returns (string name, string cid, uint256 price)"
];

const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);

let signer;
try {
  // Try to use private key if valid
  signer = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
} catch (e) {
  console.warn('Invalid private key provided, using a random wallet for demo purposes');
  signer = ethers.Wallet.createRandom().connect(provider);
}

const contract = new ethers.Contract(process.env.CONTRACT_ADDRESS, ABI, signer);

module.exports = { contract, provider, signer };
