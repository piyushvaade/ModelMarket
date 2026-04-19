const hre = require("hardhat");
const { ethers } = hre;

async function main() {
  const CONTRACT_ADDRESS = "0x9F70F28f2E11450F40b17FE779De9C7B6AccDDb2";
  const [signer] = await ethers.getSigners();
  console.log("Seeding initial model with account:", signer.address);

  const ModelMarket = await ethers.getContractAt("ModelMarket", CONTRACT_ADDRESS);

  // Registering just ONE model to ensure success with current balance
  const m = { name: "CodeReviewer-v1", price: "0.015", subPrice: "0.08" };
  
  console.log(`Registering ${m.name}...`);
  const priceWei = ethers.parseEther(m.price);
  const subPriceWei = ethers.parseEther(m.subPrice);
  const cid = `{"name": "${m.name}", "description": "Verified AI Architecture"}`;
  
  const tx = await ModelMarket.registerModel(cid, priceWei, subPriceWei, {
    value: ethers.parseEther("0.01"), // Exactly what's required
    gasLimit: 150000, // Explicitly set lower gas limit to prevent cost overshoot
    maxFeePerGas: ethers.parseUnits("30", "gwei"), // Cap gas price
    maxPriorityFeePerGas: ethers.parseUnits("25", "gwei")
  });
  
  console.log("Transaction sent, awaiting confirmation...");
  const receipt = await tx.wait();
  console.log(`✅ ${m.name} registered as Model ID 1!`);

  console.log("\n--- Seeding Complete ---");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
