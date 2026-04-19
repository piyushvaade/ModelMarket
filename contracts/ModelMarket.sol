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
    mapping(address => bool) public authorizedNodes;
    uint256 public platformFeePercentage;
    uint256 public nodeFeePercentage;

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
        uint256 subscriptionPrice;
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

    struct ModelOwnership {
        address[] owners;
        uint256[] shares; // Percentages (sum to 100)
    }

    // ============================================
    // Mappings
    // ============================================
    
    mapping(uint256 => Model) public models;
    mapping(uint256 => InferenceRequest) public requests;
    mapping(address => mapping(uint256 => uint256)) public trialCounts;
    mapping(address => mapping(uint256 => uint256)) public subscriptions; // user -> modelId -> expiryTimestamp
    mapping(uint256 => ModelOwnership) private ownershipData;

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

    event NodeRewarded(
        uint256 indexed requestId,
        address indexed node,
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

    event SubscriptionPurchased(
        uint256 indexed modelId,
        address indexed user,
        uint256 expiry,
        uint256 amount
    );

    // ============================================
    // Functions
    // ============================================
    
    /**
     * @notice Initializes the contract and sets the deployer as the marketplace admin and sets the initial node.
     * @param _initialNode The address of the initial trusted oracle node.
     */
    constructor(address _initialNode) {
        admin = msg.sender;
        authorizedNodes[_initialNode] = true;
        platformFeePercentage = 5;
        nodeFeePercentage = 5; // 5% reward to the node for computing
    }

    /**
     * @notice Adds a new authorized inference node.
     */
    function addAuthorizedNode(address _node) public {
        require(msg.sender == admin, "Only admin can add nodes");
        authorizedNodes[_node] = true;
    }

    /**
     * @notice Publishes a new AI model to the marketplace.
     * @param _cid The IPFS hash containing the model's metadata or data.
     * @param _price The price per inference request in wei.
     * @param _subscriptionPrice The price for a 30-day subscription in wei.
     */
    function registerModel(string memory _cid, uint256 _price, uint256 _subscriptionPrice) public payable {
        require(msg.value == 0.01 ether, "Staking fee of 0.01 MATIC required");
        modelCount++;
        
        models[modelCount] = Model({
            id: modelCount,
            owner: msg.sender,
            ipfsHash: _cid,
            price: _price,
            subscriptionPrice: _subscriptionPrice,
            isActive: true,
            isFlagged: false
        });

        emit ModelRegistered(modelCount, msg.sender, _cid, _price);
    }

    /**
     * @notice Publishes a new AI model with multiple co-owners and revenue split.
     */
    function publishModelMultiOwner(string memory _cid, uint256 _price, uint256 _subscriptionPrice, address[] memory _owners, uint256[] memory _shares) public payable {
        require(msg.value == 0.01 ether, "Staking fee of 0.01 MATIC required");
        require(_owners.length == _shares.length, "Mismatched arrays");
        require(_owners.length > 0, "At least one owner required");
        
        uint256 totalShares = 0;
        for (uint i = 0; i < _shares.length; i++) {
            totalShares += _shares[i];
        }
        require(totalShares == 100, "Shares must sum to 100");

        modelCount++;
        
        models[modelCount] = Model({
            id: modelCount,
            owner: msg.sender, // The primary publisher
            ipfsHash: _cid,
            price: _price,
            subscriptionPrice: _subscriptionPrice,
            isActive: true,
            isFlagged: false
        });

        ownershipData[modelCount] = ModelOwnership({
            owners: _owners,
            shares: _shares
        });

        emit ModelRegistered(modelCount, msg.sender, _cid, _price);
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
     * @notice Purchases a 30-day subscription for a model.
     * @param _modelId The unique identifier of the target model.
     */
    function subscribe(uint256 _modelId) public payable {
        require(_modelId > 0 && _modelId <= modelCount, "Model does not exist");
        Model storage model = models[_modelId];
        require(model.isActive, "Model is not active");
        require(!model.isFlagged, "Model is flagged for low quality");
        require(model.subscriptionPrice > 0, "Subscription not offered");
        require(msg.value == model.subscriptionPrice, "Incorrect subscription amount");

        // Set or extend expiry by 30 days
        uint256 currentExpiry = subscriptions[msg.sender][_modelId];
        if (currentExpiry > block.timestamp) {
            subscriptions[msg.sender][_modelId] = currentExpiry + 30 days;
        } else {
            subscriptions[msg.sender][_modelId] = block.timestamp + 30 days;
        }

        // Pay developer immediately
        uint256 platformFee = (msg.value * platformFeePercentage) / 100;
        uint256 developerAmount = msg.value - platformFee;
        
        if (platformFee > 0) {
            payable(admin).transfer(platformFee);
        }
        payable(model.owner).transfer(developerAmount);

        emit SubscriptionPurchased(_modelId, msg.sender, subscriptions[msg.sender][_modelId], msg.value);
    }

    /**
     * @notice Requests an inference using an active subscription.
     * @param _modelId The unique identifier of the target model.
     */
    function requestSubscribedInference(uint256 _modelId, string memory _input) public {
        require(_modelId > 0 && _modelId <= modelCount, "Model does not exist");
        require(subscriptions[msg.sender][_modelId] > block.timestamp, "No active subscription");
        Model storage model = models[_modelId];
        require(model.isActive, "Model is not active");
        require(!model.isFlagged, "Model is flagged for low quality");

        requestCount++;
        
        requests[requestCount] = InferenceRequest({
            id: requestCount,
            modelId: _modelId,
            user: msg.sender,
            amountPaid: 0, // Paid via subscription
            isCompleted: false // Must be false so the oracle can settle it and provide the signature proof
        });

        // We emit the standard InferenceRequested event but amount is 0
        emit InferenceRequested(requestCount, _modelId, msg.sender, 0, _input);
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

        // Verify the signature is from any authorized node
        bytes32 messageHash = keccak256(abi.encodePacked(_requestId));
        bytes32 ethSignedMessageHash = getEthSignedMessageHash(messageHash);
        address signer = recoverSigner(ethSignedMessageHash, _signature);
        require(authorizedNodes[signer], "Invalid oracle signature from unauthorized node");

        Model storage model = models[req.modelId];
        address owner = model.owner;

        req.isCompleted = true;
        
        // Calculate fee distribution (Tokenomics Phase 1)
        uint256 platformFee = (req.amountPaid * platformFeePercentage) / 100;
        uint256 nodeReward = (req.amountPaid * nodeFeePercentage) / 100;
        uint256 developerAmount = req.amountPaid - platformFee - nodeReward;
        
        // Transfer funds
        if (platformFee > 0) {
            payable(admin).transfer(platformFee);
        }
        if (nodeReward > 0) {
            payable(signer).transfer(nodeReward);
            emit NodeRewarded(_requestId, signer, nodeReward);
        }
        if (developerAmount > 0) {
            payable(owner).transfer(developerAmount);
        }

        emit InferenceSettled(_requestId, owner, developerAmount);
    }

    /**
     * @notice Settles an inference request by verifying the oracle's signature and distributing funds among multiple co-owners.
     */
    function settleInferenceMultiOwner(uint256 _requestId, bytes memory _signature) public {
        require(_requestId > 0 && _requestId <= requestCount, "Invalid request ID");
        
        InferenceRequest storage req = requests[_requestId];
        require(!req.isCompleted, "Request already completed");

        // Verify the signature is from any authorized node
        bytes32 messageHash = keccak256(abi.encodePacked(_requestId));
        bytes32 ethSignedMessageHash = getEthSignedMessageHash(messageHash);
        address signer = recoverSigner(ethSignedMessageHash, _signature);
        require(authorizedNodes[signer], "Invalid oracle signature from unauthorized node");

        req.isCompleted = true;
        
        // Calculate fee distribution
        uint256 platformFee = (req.amountPaid * platformFeePercentage) / 100;
        uint256 nodeReward = (req.amountPaid * nodeFeePercentage) / 100;
        uint256 remainder = req.amountPaid - platformFee - nodeReward;
        
        // Transfer platform & node fees
        if (platformFee > 0) {
            payable(admin).transfer(platformFee);
        }
        if (nodeReward > 0) {
            payable(signer).transfer(nodeReward);
            emit NodeRewarded(_requestId, signer, nodeReward);
        }

        ModelOwnership storage ownership = ownershipData[req.modelId];
        
        if (ownership.owners.length > 0) {
            // Multi-owner distribution
            for (uint i = 0; i < ownership.owners.length; i++) {
                uint256 shareAmount = (remainder * ownership.shares[i]) / 100;
                if (shareAmount > 0) {
                    payable(ownership.owners[i]).transfer(shareAmount);
                    emit InferenceSettled(_requestId, ownership.owners[i], shareAmount);
                }
            }
        } else {
            // Fallback for single-owner
            Model storage model = models[req.modelId];
            if (remainder > 0) {
                payable(model.owner).transfer(remainder);
                emit InferenceSettled(_requestId, model.owner, remainder);
            }
        }
    }

    /**
     * @notice Retrieves the multi-owner revenue split data for a model.
     * @param _modelId The model identifier.
     * @return owners Array of owner addresses.
     * @return shares Array of percentage shares.
     */
    function getOwnershipData(uint256 _modelId) public view returns (address[] memory owners, uint256[] memory shares) {
        ModelOwnership storage ownership = ownershipData[_modelId];
        return (ownership.owners, ownership.shares);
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
