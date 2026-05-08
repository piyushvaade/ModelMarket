export const CONTRACT_ADDRESS = "0x7DAf9133B192942059e68aDC7ee12d467a59082C";

export const CONTRACT_ABI = [
  "function registerModel(string _cid, uint256 _price, uint256 _subscriptionPrice) public payable",
  "function requestInference(uint256 _modelId, string _input) public payable",
  "function requestSubscribedInference(uint256 _modelId, string _input) public",
  "function subscribe(uint256 _modelId) public payable",
  "function requestTrial(uint256 _modelId) public",
  "function subscriptions(address user, uint256 modelId) external view returns (uint256)",
  "function models(uint256 modelId) external view returns (uint256 id, address owner, string ipfsHash, uint256 price, uint256 subscriptionPrice, bool isActive, bool isFlagged)",
  "event ModelRegistered(uint256 modelId, string cid, address owner)",
  "event InferenceRequested(uint256 requestId, uint256 modelId, address user, uint256 amount, string input)",
  "event SubscriptionPurchased(uint256 indexed modelId, address indexed user, uint256 expiry, uint256 amount)",
  "event TrialRequested(uint256 indexed modelId, address indexed user)"
];

export const AMOY_CHAIN_ID = "0x13882"; // 80002 in hex
