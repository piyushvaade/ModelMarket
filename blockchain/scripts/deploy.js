const hre = require("hardhat");
const { ethers } = hre;
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("Deploying contracts with the account:", deployer.address);
  const balance = await deployer.provider.getBalance(deployer.address);
  console.log("Account balance:", ethers.formatEther(balance));

  // 1. Deploy ModelRegistry
  console.log("\nDeploying ModelRegistry...");
  const ModelRegistry = await ethers.getContractFactory("ModelRegistry");
  const modelRegistry = await ModelRegistry.deploy();
  await modelRegistry.waitForDeployment();
  const modelRegistryAddress = await modelRegistry.getAddress();
  const modelRegistryTx = modelRegistry.deploymentTransaction();
  console.log("ModelRegistry deployed to:", modelRegistryAddress);
  console.log("Transaction hash:", modelRegistryTx.hash);

  // 2. Deploy PaymentEscrow
  console.log("\nDeploying PaymentEscrow...");
  const PaymentEscrow = await ethers.getContractFactory("PaymentEscrow");
  const paymentEscrow = await PaymentEscrow.deploy();
  await paymentEscrow.waitForDeployment();
  const paymentEscrowAddress = await paymentEscrow.getAddress();
  const paymentEscrowTx = paymentEscrow.deploymentTransaction();
  console.log("PaymentEscrow deployed to:", paymentEscrowAddress);
  console.log("Transaction hash:", paymentEscrowTx.hash);

  // 3. Store deployed addresses
  const addresses = {
    ModelRegistry: modelRegistryAddress,
    PaymentEscrow: paymentEscrowAddress,
    network: hre.network.name,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
  };

  const addressesPath = path.join(process.cwd(), "deployed_addresses.json");
  fs.writeFileSync(addressesPath, JSON.stringify(addresses, null, 2));
  console.log("\nDeployed addresses saved to:", addressesPath);

  // 4. Export ABIs
  exportABI("ModelRegistry");
  exportABI("PaymentEscrow");
}

function exportABI(contractName) {
  try {
    const artifactPath = path.join(process.cwd(), "artifacts/contracts", `${contractName}.sol`, `${contractName}.json`);
    const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
    const abiPath = path.join(process.cwd(), "deployed_abis", `${contractName}.json`);
    
    if (!fs.existsSync(path.dirname(abiPath))) {
      fs.mkdirSync(path.dirname(abiPath), { recursive: true });
    }
    
    fs.writeFileSync(abiPath, JSON.stringify(artifact.abi, null, 2));
    console.log(`ABI for ${contractName} exported to:`, abiPath);
  } catch (error) {
    console.error(`Failed to export ABI for ${contractName}:`, error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
