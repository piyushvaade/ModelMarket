// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title ModelMarket
 * @dev A simplified marketplace for AI models, allowing users to publish models, 
 *      request inferences, and settle payments cleanly.
 */
contract ModelMarket {
    
    // ============================================
    // State Variables
    // ============================================

    address public admin;
    address public oracleNode;
    uint256 public platformFeePercentage;

    uint256 public modelCount;
    uint256 public requestCount;

    // ============================================
    // Structs
    // ============================================

    struct Model {
        uint256 id;
        address owner;
        string ipfsHash;
        uint256 price;
        bool isActive;
        bool isFlagged;
    }

    struct InferenceRequest {
        uint256 id;
        uint256 modelId;
        address user;
        uint256 amountPaid;
        bool isCompleted;
    }

    // ============================================
    // Mappings
    // ============================================
    
    mapping(uint256 => Model) public models;
    mapping(uint256 => InferenceRequest) public requests;
    mapping(address => mapping(uint256 => uint256)) public trialCounts;

    // ============================================
    // Events
    // ============================================

    event ModelRegistered(
        uint256 indexed modelId,
        address indexed owner,
        string cid,
        uint256 price
    );

    event InferenceRequested(
        uint256 indexed requestId,
        uint256 indexed modelId,
        address indexed user,
        uint256 amount,
        string input
    );

    event InferenceSettled(
        uint256 indexed requestId,
        address indexed developer,
        uint256 amount
    );

    event TrialRequested(
        uint256 indexed modelId,
        address indexed user
    );

    event ModelFlagged(
        uint256 indexed modelId
    );

    event RefundClaimed(
        uint256 indexed requestId,
        address indexed user,
        uint256 amount
    );

    // ============================================
    // Functions
    // ============================================
    
    /**
     * @notice Initializes the contract and sets the deployer as the marketplace admin and sets the oracle node.
     * @param _oracleNode The address of the trusted oracle node that signs successful inference requests.
     */
    constructor(address _oracleNode) {
        admin = msg.sender;
        oracleNode = _oracleNode;
        platformFeePercentage = 5;
    }

    event ModelRegistered(
        uint256 modelId,
        string cid,
        address owner
    );

    /**
     * @notice Publishes a new AI model to the marketplace.
     * @param _cid The IPFS hash (CID) containing the model's metadata or data.
     * @param _price The price per inference request in wei.
     */
    function registerModel(string memory _cid, uint256 _price) public payable {
        require(msg.value == 0.01 ether, "Staking fee of 0.01 MATIC required");
        modelCount++;
        
        models[modelCount] = Model({
            id: modelCount,
            owner: msg.sender,
            ipfsHash: _cid,
            price: _price,
            isActive: true,
            isFlagged: false
        });

        emit ModelRegistered(modelCount, _cid, msg.sender);
    }

    /**
     * @notice Requests an inference from a listed model by paying the required price.
     * @param _modelId The unique identifier of the target model.
     */
    function requestInference(uint256 _modelId, string memory _input) public payable {
        require(_modelId > 0 && _modelId <= modelCount, "Model does not exist");
        
        Model storage model = models[_modelId];
        require(model.isActive, "Model is not active");
        require(!model.isFlagged, "Model is flagged for low quality");
        require(msg.value == model.price, "Incorrect payment amount");

        requestCount++;
        
        requests[requestCount] = InferenceRequest({
            id: requestCount,
            modelId: _modelId,
            user: msg.sender,
            amountPaid: msg.value,
            isCompleted: false
        });

        emit InferenceRequested(requestCount, _modelId, msg.sender, msg.value, _input);
    }

    /**
     * @notice Requests a free trial inference for a model.
     * @param _modelId The unique identifier of the target model.
     */
    function requestTrial(uint256 _modelId) public {
        require(_modelId > 0 && _modelId <= modelCount, "Model does not exist");
        require(trialCounts[msg.sender][_modelId] < 3, "Trial limit exceeded for this model");
        
        trialCounts[msg.sender][_modelId]++;
        
        emit TrialRequested(_modelId, msg.sender);
    }

    /**
     * @notice Settles an inference request by verifying the oracle's signature and releasing funds.
     * @param _requestId The unique identifier of the inference request to settle.
     * @param _signature The ECDSA signature from the oracle node proving successful inference.
     */
    function settleInference(uint256 _requestId, bytes memory _signature) public {
        require(_requestId > 0 && _requestId <= requestCount, "Invalid request ID");
        
        InferenceRequest storage req = requests[_requestId];
        require(!req.isCompleted, "Request already completed");

        // Verify the signature
        bytes32 messageHash = keccak256(abi.encodePacked(_requestId));
        bytes32 ethSignedMessageHash = getEthSignedMessageHash(messageHash);
        require(recoverSigner(ethSignedMessageHash, _signature) == oracleNode, "Invalid oracle signature");

        Model storage model = models[req.modelId];
        address owner = model.owner;

        req.isCompleted = true;
        
        // Calculate fee distribution
        uint256 platformFee = (req.amountPaid * platformFeePercentage) / 100;
        uint256 developerAmount = req.amountPaid - platformFee;
        
        // Transfer funds
        if (platformFee > 0) {
            payable(admin).transfer(platformFee);
        }
        payable(owner).transfer(developerAmount);

        emit InferenceSettled(_requestId, owner, developerAmount);
    }

    /**
     * @notice Flags a model for poor quality (only callable by admin/backend).
     * @param _modelId The unique identifier of the model to flag.
     */
    function flagModel(uint256 _modelId) public {
        require(msg.sender == admin, "Only admin can flag models");
        require(_modelId > 0 && _modelId <= modelCount, "Model does not exist");
        
        models[_modelId].isFlagged = true;
        
        emit ModelFlagged(_modelId);
    }

    /**
     * @notice Claims a refund for an incomplete inference request on a flagged model.
     * @param _requestId The ID of the unsettled request.
     */
    function claimRefund(uint256 _requestId) public {
        require(_requestId > 0 && _requestId <= requestCount, "Invalid request ID");
        
        InferenceRequest storage req = requests[_requestId];
        require(req.user == msg.sender, "Not your request");
        require(!req.isCompleted, "Request already completed/settled");
        
        Model storage model = models[req.modelId];
        require(model.isFlagged, "Model is not flagged");

        req.isCompleted = true; // Mark as resolved so it can't be double-refunded

        payable(msg.sender).transfer(req.amountPaid);

        emit RefundClaimed(_requestId, msg.sender, req.amountPaid);
    }

    // ============================================
    // ECDSA Signature Helpers
    // ============================================

    function getEthSignedMessageHash(bytes32 _messageHash) internal pure returns (bytes32) {
        return keccak256(abi.encodePacked("\x19Ethereum Signed Message:\n32", _messageHash));
    }

    function recoverSigner(bytes32 _ethSignedMessageHash, bytes memory _signature) internal pure returns (address) {
        (uint8 v, bytes32 r, bytes32 s) = splitSignature(_signature);
        return ecrecover(_ethSignedMessageHash, v, r, s);
    }

    function splitSignature(bytes memory sig) internal pure returns (uint8, bytes32, bytes32) {
        require(sig.length == 65, "Invalid signature length");

        bytes32 r;
        bytes32 s;
        uint8 v;

        assembly {
            // first 32 bytes, after the length prefix
            r := mload(add(sig, 32))
            // second 32 bytes
            s := mload(add(sig, 64))
            // final byte (first byte of the next 32 bytes)
            v := byte(0, mload(add(sig, 96)))
        }

        return (v, r, s);
    }
}
