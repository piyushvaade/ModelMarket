// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract PaymentEscrow {
    struct Request {
        uint256 modelId;
        address user;
        uint256 amount;
        bool settled;
    }

    mapping(uint256 => Request) public requests;
    uint256 public nextRequestId;

    event InferenceRequested(uint256 indexed requestId, uint256 indexed modelId, address indexed user);
    event InferenceSettled(uint256 indexed requestId, uint256 indexed modelId, address indexed owner);

    function depositAndRequest(uint256 modelId) public payable {
        require(msg.value > 0, "Payment required");
        uint256 requestId = nextRequestId++;
        requests[requestId] = Request(modelId, msg.sender, msg.value, false);
        emit InferenceRequested(requestId, modelId, msg.sender);
    }

    function releasePayment(uint256 requestId, address payable owner) public {
        Request storage req = requests[requestId];
        require(!req.settled, "Already settled");
        req.settled = true;
        owner.transfer(req.amount);
        emit InferenceSettled(requestId, req.modelId, owner);
    }
}
