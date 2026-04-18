export const CONTRACT_ADDRESS = "0x25B46b4e37c3cbD8B9A28E1051d3771aaa7Db416";

export const CONTRACT_ABI = [
  "function registerModel(string memory _cid, uint256 _price) public payable",
  "function requestInference(uint256 _modelId, string memory _input) public payable",
  "function models(uint256 modelId) external view returns (uint256 id, address owner, string ipfsHash, uint256 price, bool isActive)",
  "event ModelRegistered(uint256 modelId, string cid, address owner)",
  "event InferenceRequested(uint256 requestId, uint256 modelId, address user, uint256 amount, string input)"
];

export const AMOY_CHAIN_ID = "0x13882"; // 80002 in hex
