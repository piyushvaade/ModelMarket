// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ModelRegistry {
    struct Model {
        address owner;
        string ipfsCID;
        uint256 price;
    }

    mapping(uint256 => Model) public models;
    uint256 public nextModelId;

    event ModelRegistered(uint256 indexed modelId, address indexed owner, string cid, uint256 price);

    function registerModel(string memory ipfsCID, uint256 price) public {
        uint256 modelId = nextModelId++;
        models[modelId] = Model(msg.sender, ipfsCID, price);
        emit ModelRegistered(modelId, msg.sender, ipfsCID, price);
    }
}
