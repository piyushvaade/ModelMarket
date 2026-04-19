export const CONTRACT_ADDRESS = "0x70523c05CcEa8EfBAe4059C33ADC470C267277b6";

export const CONTRACT_ABI = [
  "function publishModel(string memory _ipfsHash, uint256 _price) public",
  "function requestInference(uint256 _modelId, string memory _input) public payable",
  "function models(uint256 modelId) external view returns (uint256 id, address owner, string ipfsHash, uint256 price, bool isActive)",
  "event ModelPublished(uint256 indexed modelId, address indexed owner, string ipfsHash, uint256 price)",
  "event InferenceRequested(uint256 indexed requestId, uint256 indexed modelId, address indexed user, uint256 amount, string input)"
];

export const AMOY_CHAIN_ID = "0x13882"; // 80002 in hex
