// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title ModelMarket
 * @notice Enterprise-grade Smart Contract for AI Model Marketplace.
 * @dev Supports Single and Fractional Governance Ownership models with a pull-payment architecture.
 */
contract ModelMarket {
    
    // ============================================
    // State Constants & Variables
    // ============================================

    address public admin;
    address public oracleNode;
    uint256 public constant PLATFORM_FEE_BPS = 500; // 5% fee represents 500 basis points
    uint256 public constant MAX_BPS = 10000;
    uint256 public constant MAX_OWNERS = 10;
    uint256 public votingWindow = 5 minutes; // Hackathon-friendly short voting window

    bool private locked; // Reentrancy Guard
    
    uint256 public modelCount;
    uint256 public requestCount;
    uint256 public proposalCount;

    // ============================================
    // Structs & Enums
    // ============================================

    struct Model {
        uint256 id;
        string name;
        string ipfsHash;
        uint256 price;
        bool isActive;
        string endpoint;
    }

    struct ModelOwnership {
        bool isMultiOwner;
        address singleOwner;
        address[] owners;
        mapping(address => uint256) sharesBPS;
    }

    struct InferenceRequest {
        uint256 id;
        uint256 modelId;
        address user;
        uint256 amountPaid;
        bool isCompleted;
    }

    enum ProposalType {
        CHANGE_PRICE,
        TRANSFER_SHARE
    }

    struct Proposal {
        uint256 id;
        uint256 modelId;
        ProposalType pType;
        address proposer;
        
        // Payload
        address targetFromAccount;
        address targetToAccount;
        uint256 newValue; // bpsAmount or newPrice
        
        uint256 creationTime;
        uint256 deadline;
        uint256 votesForWeight;
        bool executed;
        
        // Governance Snapshots
        mapping(address => uint256) snapshotShares;
    }

    // ============================================
    // Mappings
    // ============================================
    
    mapping(uint256 => Model) public models;
    mapping(uint256 => ModelOwnership) public ownershipData;
    mapping(uint256 => InferenceRequest) public requests;
    mapping(address => uint256) public pendingWithdrawals;
    
    mapping(uint256 => Proposal) public proposals;
    mapping(uint256 => mapping(address => bool)) public hasVoted; // proposalId => user => votedStatus
    
    // Tracks current active proposal per model (Only 1 active proposal per model at a time)
    mapping(uint256 => uint256) public activeProposalForModel;

    // ============================================
    // Events
    // ============================================

    event ModelPublished(uint256 modelId, address[] owners, uint256[] shares);
    event InferenceRequested(uint256 requestId, uint256 modelId, address user, uint256 amount);
    event InferenceSettled(uint256 requestId, address oracleProvider, uint256 userDistributedAmount);
    event ProposalCreated(uint256 modelId, uint256 proposalId, uint8 proposalType);
    event ProposalExecuted(uint256 modelId, uint256 proposalId);
    event EarningsWithdrawn(uint256 modelId, address owner, uint256 amount);
    event OwnershipTransferred(uint256 modelId, address from, address to);
    event ShareTransferred(uint256 modelId, address from, address to, uint256 sharesBPS);

    // ============================================
    // Modifiers
    // ============================================

    modifier nonReentrant() {
        require(!locked, "ReentrancyGuard: reentrant call");
        locked = true;
        _;
        locked = false;
    }

    modifier onlyModelOwner(uint256 _modelId) {
        require(_modelId > 0 && _modelId <= modelCount, "Invalid modelId");
        ModelOwnership storage mo = ownershipData[_modelId];
        if (mo.isMultiOwner) {
            require(mo.sharesBPS[msg.sender] > 0, "Not a fractional owner");
        } else {
            require(msg.sender == mo.singleOwner, "Not the owner");
        }
        _;
    }

    // ============================================
    // Constructor
    // ============================================
    
    /**
     * @notice Initializes the contract platform administration variables.
     * @param _oracleNode The oracle node address capable of solving inference requirements.
     */
    constructor(address _oracleNode) {
        admin = msg.sender;
        oracleNode = _oracleNode;
    }

    // ============================================
    // Write Functions - Publishing
    // ============================================
    
    /**
     * @notice Publishes a new AI model for Single Ownership schema.
     * @param _name Model name identifier.
     * @param _ipfsHash The IPFS hash referencing model files or definitions.
     * @param _price The exact cost in wei required per request.
     * @param _endpoint The api endpoint for backend inference.
     */
    function publishModel(string memory _name, string memory _ipfsHash, uint256 _price, string memory _endpoint) public {
        modelCount++;
        
        models[modelCount] = Model({
            id: modelCount,
            name: _name,
            ipfsHash: _ipfsHash,
            price: _price,
            isActive: true,
            endpoint: _endpoint
        });
        
        ModelOwnership storage mo = ownershipData[modelCount];
        mo.isMultiOwner = false;
        mo.singleOwner = msg.sender;
        
        address[] memory tempOwners = new address[](1);
        tempOwners[0] = msg.sender;
        uint256[] memory tempShares = new uint256[](1);
        tempShares[0] = MAX_BPS;

        emit ModelPublished(modelCount, tempOwners, tempShares);
    }

    /**
     * @notice Publishes a new AI model with Fractional Ownership rules encoded.
     * @param _name Model name identifier.
     * @param _ipfsHash Immutable content IPFS hash.
     * @param _price The wei required for inference.
     * @param _endpoint API endpoint routing.
     * @param _owners The distinct user addresses making up the ownership structure.
     * @param _sharesBPS The exact fractional split of owners adding precisely to 10000 BPS.
     */
    function publishModelMulti(
        string memory _name, 
        string memory _ipfsHash, 
        uint256 _price, 
        string memory _endpoint, 
        address[] memory _owners, 
        uint256[] memory _sharesBPS
    ) public {
        require(_owners.length > 0 && _owners.length <= MAX_OWNERS, "Invalid total owners");
        require(_owners.length == _sharesBPS.length, "Array lengths mismatch");
        
        modelCount++;
        
        models[modelCount] = Model({
            id: modelCount,
            name: _name,
            ipfsHash: _ipfsHash,
            price: _price,
            isActive: true,
            endpoint: _endpoint
        });
        
        ModelOwnership storage mo = ownershipData[modelCount];
        mo.isMultiOwner = true;
        
        uint256 totalBps = 0;
        for (uint256 i = 0; i < _owners.length; i++) {
            address currOwner = _owners[i];
            require(currOwner != address(0), "Cannot assign 0x0 address");
            require(mo.sharesBPS[currOwner] == 0, "Duplicate owner addresses are prohibited");
            require(_sharesBPS[i] > 0, "Cannot assign 0 BPS");
            
            mo.sharesBPS[currOwner] = _sharesBPS[i];
            mo.owners.push(currOwner);
            totalBps += _sharesBPS[i];
        }
        
        require(totalBps == MAX_BPS, "Multi-Ownership shares MUST sum exactly 10000 BPS");

        emit ModelPublished(modelCount, _owners, _sharesBPS);
    }

    /**
     * @notice Unpublishes an existing AI model (CASE 1: Single Ownership only).
     * @param _modelId The unique identifier of the target model.
     */
    function unpublishModel(uint256 _modelId) public onlyModelOwner(_modelId) {
        ModelOwnership storage mo = ownershipData[_modelId];
        require(!mo.isMultiOwner, "Fractional multi-owner models cannot be un-published arbitrarily");
        models[_modelId].isActive = false;
    }

    // ============================================
    // Write Functions - Market Transactions
    // ============================================

    /**
     * @notice Request and deposit funds for computation inference.
     * @param _modelId ID of the target.
     */
    function requestInference(uint256 _modelId) public payable nonReentrant {
        require(_modelId > 0 && _modelId <= modelCount, "Model invalid");
        
        Model storage model = models[_modelId];
        require(model.isActive, "Model disabled");
        require(msg.value == model.price, "Exact price required");

        requestCount++;
        requests[requestCount] = InferenceRequest({
            id: requestCount,
            modelId: _modelId,
            user: msg.sender,
            amountPaid: msg.value,
            isCompleted: false
        });

        emit InferenceRequested(requestCount, _modelId, msg.sender, msg.value);
    }

    /**
     * @notice Authorizes job completion based on an ECDSA signature and properly routes distributed payload logic.
     * @param _requestId Specific target inference execution.
     * @param _signature Signature given by off-chain trusted oracle acknowledging inference response execution.
     */
    function settleInference(uint256 _requestId, bytes memory _signature) public nonReentrant {
        require(_requestId > 0 && _requestId <= requestCount, "Invalid request ID");
        
        InferenceRequest storage req = requests[_requestId];
        require(!req.isCompleted, "Already settled");

        // ECDSA Verify (Must map exactly to oracleNode)
        bytes32 messageHash = keccak256(abi.encodePacked(_requestId));
        bytes32 ethSignedMessageHash = getEthSignedMessageHash(messageHash);
        require(recoverSigner(ethSignedMessageHash, _signature) == oracleNode, "Invalid signature provider");

        req.isCompleted = true;
        
        // Fee computation based on 10000 BPS standard system
        uint256 totalAmount = req.amountPaid;
        uint256 platformFee = (totalAmount * PLATFORM_FEE_BPS) / MAX_BPS;
        uint256 distribAmount = totalAmount - platformFee;
        
        // Route Protocol Fees
        if (platformFee > 0) {
            pendingWithdrawals[admin] += platformFee;
        }

        ModelOwnership storage mo = ownershipData[req.modelId];
        
        if (!mo.isMultiOwner) {
            // Case 1: Simple execution for single-owners
            pendingWithdrawals[mo.singleOwner] += distribAmount;
        } else {
            // Case 2: Multi-owner execution handling rounding distribution edges.
            uint256 runningDistributed = 0;
            address largestHolder = address(0);
            uint256 maxBpsAmount = 0;

            for (uint256 i = 0; i < mo.owners.length; i++) {
                address curr = mo.owners[i];
                uint256 individualBps = mo.sharesBPS[curr];
                
                uint256 fractionalPayout = (distribAmount * individualBps) / MAX_BPS;
                pendingWithdrawals[curr] += fractionalPayout;
                runningDistributed += fractionalPayout;

                if (individualBps > maxBpsAmount) {
                    maxBpsAmount = individualBps;
                    largestHolder = curr;
                }
            }

            // Remainder logic: Unassigned WEI caused by integer-division truncation goes to largest shareholder.
            uint256 remainder = distribAmount - runningDistributed;
            if (remainder > 0 && largestHolder != address(0)) {
                pendingWithdrawals[largestHolder] += remainder;
            }
        }

        emit InferenceSettled(_requestId, oracleNode, distribAmount);
    }
    
    /**
     * @notice Execution gateway for individuals routing payouts outward to native wallets via "Pull Method".
     */
    function withdrawEarnings() public nonReentrant {
        uint256 amount = pendingWithdrawals[msg.sender];
        require(amount > 0, "No funds");

        // Follow exact checks-effects-interactions protocol
        pendingWithdrawals[msg.sender] = 0;
        
        // Safe transfer
        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "ETH transfer failed");

        // Emitting with '0' as modelId since this aggregates universally.
        emit EarningsWithdrawn(0, msg.sender, amount);
    }

    // ============================================
    // Multi-Owner Governance Features
    // ============================================

    /**
     * @notice Trigger creation sequence for global parameters changes (Multi-owner specific).
     */
    function proposeAction(uint256 _modelId, ProposalType _pType, address _targetFromAccount, address _targetToAccount, uint256 _value) public onlyModelOwner(_modelId) nonReentrant {
        ModelOwnership storage mo = ownershipData[_modelId];
        require(mo.isMultiOwner, "Not multi-owner");

        uint256 currentActive = activeProposalForModel[_modelId];
        if (currentActive != 0) {
            // Cannot overlap active voting deadlines
            require(proposals[currentActive].executed || block.timestamp > proposals[currentActive].deadline, "Active proposal exists");
        }

        if (_pType == ProposalType.TRANSFER_SHARE) {
            require(msg.sender == _targetFromAccount, "Can only propose to transfer own shares");
            require(_value > 0 && _value <= mo.sharesBPS[_targetFromAccount], "Invalid transfer BPS amount");
            require(_targetToAccount != address(0), "Blackhole transfer forbidden");
        }

        proposalCount++;
        Proposal storage newProp = proposals[proposalCount];
        newProp.id = proposalCount;
        newProp.modelId = _modelId;
        newProp.pType = _pType;
        newProp.proposer = msg.sender;
        newProp.targetFromAccount = _targetFromAccount;
        newProp.targetToAccount = _targetToAccount;
        newProp.newValue = _value;
        newProp.creationTime = block.timestamp;
        newProp.deadline = block.timestamp + votingWindow;
        newProp.executed = false;
        
        // Perform Immutable Weight Capturing Snapshot
        for (uint256 i = 0; i < mo.owners.length; i++) {
            address curr = mo.owners[i];
            newProp.snapshotShares[curr] = mo.sharesBPS[curr];
        }

        activeProposalForModel[_modelId] = proposalCount;

        emit ProposalCreated(_modelId, proposalCount, uint8(_pType));
    }
    
    /**
     * @notice Allows verified share-holders captured in the exact proposal snapshot to cast votes.
     */
    function vote(uint256 _proposalId) public {
        require(_proposalId > 0 && _proposalId <= proposalCount, "Invalid proposal");
        Proposal storage prop = proposals[_proposalId];
        require(block.timestamp <= prop.deadline, "Voting period ended");
        require(!prop.executed, "Already executed");
        require(!hasVoted[_proposalId][msg.sender], "Duplicate voting");

        uint256 voterWeight = prop.snapshotShares[msg.sender];
        require(voterWeight > 0, "No voting rights at snapshot");

        hasVoted[_proposalId][msg.sender] = true;
        prop.votesForWeight += voterWeight;
    }

    /**
     * @notice Execute payload changes dynamically providing 50% majority checks cross positively.
     */
    function executeProposal(uint256 _proposalId) public nonReentrant {
        require(_proposalId > 0 && _proposalId <= proposalCount, "Invalid proposal");
        Proposal storage prop = proposals[_proposalId];
        require(!prop.executed, "Already executed");

        // Governance logic requires > 5000 / 10000 BPS to succeed
        require(prop.votesForWeight > 5000, "Threshold not met");

        prop.executed = true;

        if (prop.pType == ProposalType.CHANGE_PRICE) {
            models[prop.modelId].price = prop.newValue;
        } 
        else if (prop.pType == ProposalType.TRANSFER_SHARE) {
            _transferShareInternal(prop.modelId, prop.targetFromAccount, prop.targetToAccount, prop.newValue);
        }

        emit ProposalExecuted(prop.modelId, _proposalId);
    }

    // ============================================
    // Ownership Transfer Executions
    // ============================================
    
    /**
     * @notice Single-Owner specific full rights transfer.
     */
    function transferOwnershipSingle(uint256 _modelId, address _to) public onlyModelOwner(_modelId) {
        ModelOwnership storage mo = ownershipData[_modelId];
        require(!mo.isMultiOwner, "Multi-owners must transfer shares blockwise");
        require(_to != address(0), "Cannot send to null");
        
        mo.singleOwner = _to;
        emit OwnershipTransferred(_modelId, msg.sender, _to);
    }

    /**
     * @dev Internal helper executing logical mapping loops to execute partial share transfers.
     */
    function _transferShareInternal(uint256 _modelId, address _from, address _to, uint256 _bpsAmount) internal {
        ModelOwnership storage mo = ownershipData[_modelId];
        require(mo.sharesBPS[_from] >= _bpsAmount, "Insufficient shares structure");
        
        // Mutate origin mapping
        mo.sharesBPS[_from] -= _bpsAmount;
        
        // Mutate destination mapping
        if (mo.sharesBPS[_to] == 0) {
            // New user inclusion check
            require(mo.owners.length < MAX_OWNERS, "Exceeds 10-owner limits");
            mo.owners.push(_to);
        }
        mo.sharesBPS[_to] += _bpsAmount;
        
        // Normalization protocol (Cleaning arrays if fully divested)
        if (mo.sharesBPS[_from] == 0) {
            _purgeZeroAddressFromOwners(mo, _from);
        }

        emit ShareTransferred(_modelId, _from, _to, _bpsAmount);
    }

    function _purgeZeroAddressFromOwners(ModelOwnership storage mo, address _targetPurged) internal {
        uint256 len = mo.owners.length;
        for (uint256 i = 0; i < len; i++) {
            if (mo.owners[i] == _targetPurged) {
                // Swap completely with last element logic and pop array end
                mo.owners[i] = mo.owners[len - 1];
                mo.owners.pop();
                break;
            }
        }
    }

    // ============================================
    // ECDSA Signature Framework
    // ============================================

    function getEthSignedMessageHash(bytes32 _messageHash) internal pure returns (bytes32) {
        return keccak256(abi.encodePacked("\x19Ethereum Signed Message:\n32", _messageHash));
    }

    function recoverSigner(bytes32 _ethSignedMessageHash, bytes memory _signature) internal pure returns (address) {
        (uint8 v, bytes32 r, bytes32 s) = splitSignature(_signature);
        return ecrecover(_ethSignedMessageHash, v, r, s);
    }

    function splitSignature(bytes memory sig) internal pure returns (uint8, bytes32, bytes32) {
        require(sig.length == 65, "Invalid signature length verification");
        bytes32 r; bytes32 s; uint8 v;
        assembly {
            r := mload(add(sig, 32))
            s := mload(add(sig, 64))
            v := byte(0, mload(add(sig, 96)))
        }
        return (v, r, s);
    }
}
