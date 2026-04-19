const { ethers } = require('ethers');

const ABI = [
  "event ModelRegistered(uint256 indexed modelId, address indexed owner, string cid, uint256 price)",
  "event InferenceRequested(uint256 indexed requestId, uint256 indexed modelId, address indexed user, uint256 amount, string input)",
  "event InferenceSettled(uint256 indexed requestId, address indexed developer, uint256 amount)",
  "function settleInference(uint256 _requestId, bytes memory _signature) public",
  "function registerModel(string memory _cid, uint256 _price) public payable",
  "function models(uint256 modelId) external view returns (uint256 id, address owner, string ipfsHash, uint256 price, bool isActive)"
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
