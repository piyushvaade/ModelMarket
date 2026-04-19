const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("ModelMarket - Multi-Owner Revenue Sharing", function () {
    let market, deployer, oracle, alice, bob, charlie, admin;
    let accounts;

    beforeEach(async function () {
        accounts = await ethers.getSigners();
        [deployer, oracle, alice, bob, charlie, admin] = accounts;

        const Market = await ethers.getContractFactory("ModelMarket");
        market = await Market.deploy(oracle.address);
    });

    it("Should correctly distribute funds based on percentage shares", async function () {
        // Alice publishes a model and adds Bob and Charlie as co-owners.
        // Split: Alice (50%), Bob (30%), Charlie (20%)
        const owners = [alice.address, bob.address, charlie.address];
        const shares = [50, 30, 20];
        
        // Staking fee is 0.01 ether, inference price is 1.0 ether.
        await market.connect(alice).publishModelMultiOwner(
            "ipfsHash", 
            ethers.parseEther("1.0"), 
            ethers.parseEther("5.0"), 
            owners, 
            shares, 
            { value: ethers.parseEther("0.01") }
        );
        
        // Check ownership data is correct
        const ownershipData = await market.getOwnershipData(1);
        expect(ownershipData.owners.length).to.equal(3);
        expect(ownershipData.shares[0]).to.equal(50);
        expect(ownershipData.shares[1]).to.equal(30);
        expect(ownershipData.shares[2]).to.equal(20);

        // Charlie (or any user) requests an inference by paying 1.0 ether
        await market.connect(charlie).requestInference(1, "input data", { value: ethers.parseEther("1.0") });

        // Oracle creates signature for settlement
        const messageHash = ethers.solidityPackedKeccak256(["uint256"], [1]);
        const sig = await oracle.signMessage(ethers.getBytes(messageHash));
        
        // Capture balances before settlement
        const balanceBeforeAlice = await ethers.provider.getBalance(alice.address);
        const balanceBeforeBob = await ethers.provider.getBalance(bob.address);
        const balanceBeforeCharlie = await ethers.provider.getBalance(charlie.address);
        const balanceBeforeOracle = await ethers.provider.getBalance(oracle.address);

        // Settle inference
        const tx = await market.connect(oracle).settleInferenceMultiOwner(1, sig);
        const receipt = await tx.wait();

        // Calculate expected distributions:
        // Total = 1.0 ether
        // Platform fee = 5% = 0.05 ether
        // Node fee = 5% = 0.05 ether
        // Remainder = 0.9 ether
        // Alice = 50% of 0.9 = 0.45 ether
        // Bob = 30% of 0.9 = 0.27 ether
        // Charlie = 20% of 0.9 = 0.18 ether
        
        const balanceAfterAlice = await ethers.provider.getBalance(alice.address);
        const balanceAfterBob = await ethers.provider.getBalance(bob.address);
        const balanceAfterCharlie = await ethers.provider.getBalance(charlie.address);
        
        expect(balanceAfterAlice - balanceBeforeAlice).to.equal(ethers.parseEther("0.45"));
        expect(balanceAfterBob - balanceBeforeBob).to.equal(ethers.parseEther("0.27"));
        
        // Oracle pays gas, so balanceAfterOracle is harder to check exactly, 
        // but we verify the developer payouts.
    });
});


