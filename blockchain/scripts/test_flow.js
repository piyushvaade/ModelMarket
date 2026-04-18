const hre = require("hardhat");
const { ethers } = hre;
const fs = require("fs");
const path = require("path");

async function main() {
  // Load deployed addresses
  const addressesPath = path.join(process.cwd(), "deployed_addresses.json");
  if (!fs.existsSync(addressesPath)) {
    throw new Error("Deployed addresses not found. Please run deploy.js first.");
  }
  const addresses = JSON.parse(fs.readFileSync(addressesPath, "utf8"));

  const [signer] = await ethers.getSigners();
  console.log("Testing with account:", signer.address);

  // Initialize Contracts
  const ModelRegistry = await ethers.getContractAt("ModelRegistry", addresses.ModelRegistry);
  const PaymentEscrow = await ethers.getContractAt("PaymentEscrow", addresses.PaymentEscrow);

  console.log("\n--- Starting End-to-End Flow Test ---");

  // 1. Call registerModel
  console.log("\n[1] Registering Model...");
  const ipfsCID = "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco";
  const price = ethers.parseEther("0.0001");
  const regTx = await ModelRegistry.registerModel(ipfsCID, price);
  const regReceipt = await regTx.wait();
  
  // Find event in receipt
  const regEvent = regReceipt.logs.find(log => {
    try {
      return ModelRegistry.interface.parseLog(log).name === "ModelRegistered";
    } catch (e) {
      return false;
    }
  });
  
  if (regEvent) {
    const parsed = ModelRegistry.interface.parseLog(regEvent);
    console.log("✅ ModelRegistered Event Emitted!");
    console.log("Payload:", {
      modelId: parsed.args.modelId.toString(),
      owner: parsed.args.owner,
      cid: parsed.args.cid,
      price: ethers.formatEther(parsed.args.price) + " MATIC"
    });
  }

  // 2. Call depositAndRequest
  console.log("\n[2] Depositing and Requesting Inference...");
  const modelId = 0; // Assuming it's the first model
  const depTx = await PaymentEscrow.depositAndRequest(modelId, { value: price });
  const depReceipt = await depTx.wait();

  const depEvent = depReceipt.logs.find(log => {
    try {
      return PaymentEscrow.interface.parseLog(log).name === "InferenceRequested";
    } catch (e) {
      return false;
    }
  });

  if (depEvent) {
    const parsed = PaymentEscrow.interface.parseLog(depEvent);
    console.log("✅ InferenceRequested Event Emitted!");
    console.log("Payload:", {
      requestId: parsed.args.requestId.toString(),
      modelId: parsed.args.modelId.toString(),
      user: parsed.args.user
    });
    
    const requestId = parsed.args.requestId;

    // 3. Call releasePayment
    console.log("\n[3] Releasing Payment (Settlement)...");
    const relTx = await PaymentEscrow.releasePayment(requestId, signer.address); // Settling to signer for test
    const relReceipt = await relTx.wait();

    const relEvent = relReceipt.logs.find(log => {
      try {
        return PaymentEscrow.interface.parseLog(log).name === "InferenceSettled";
      } catch (e) {
        return false;
      }
    });

    if (relEvent) {
      const parsed = PaymentEscrow.interface.parseLog(relEvent);
      console.log("✅ InferenceSettled Event Emitted!");
      console.log("Payload:", {
        requestId: parsed.args.requestId.toString(),
        modelId: parsed.args.modelId.toString(),
        owner: parsed.args.owner
      });
    }
  }

  console.log("\n--- End-to-End Flow Test Completed Successfully ---");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
