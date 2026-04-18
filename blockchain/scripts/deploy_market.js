const hre = require("hardhat");
const { ethers } = hre;
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("Deploying ModelMarket with the account:", deployer.address);
  const balance = await deployer.provider.getBalance(deployer.address);
  console.log("Account balance:", ethers.formatEther(balance));

  // Using the deployer as the Oracle for simplicity in this demo
  const oracleNodeAddress = deployer.address;

  console.log("\nDeploying ModelMarket...");
  const ModelMarket = await ethers.getContractFactory("ModelMarket");
  const modelMarket = await ModelMarket.deploy(oracleNodeAddress, {
      maxFeePerGas: ethers.parseUnits("32", "gwei"),
      maxPriorityFeePerGas: ethers.parseUnits("30", "gwei")
  });
  await modelMarket.waitForDeployment();
  
  const contractAddress = await modelMarket.getAddress();
  console.log("✅ ModelMarket deployed to:", contractAddress);
  console.log("Transaction hash:", modelMarket.deploymentTransaction().hash);

  // Store deployed addresses
  const addressesPath = path.join(process.cwd(), "deployed_addresses.json");
  let addresses = {};
  if (fs.existsSync(addressesPath)) {
    addresses = JSON.parse(fs.readFileSync(addressesPath, "utf8"));
  }
  addresses.ModelMarket = contractAddress;
  addresses.lastDeployed = "ModelMarket";
  
  fs.writeFileSync(addressesPath, JSON.stringify(addresses, null, 2));
  console.log("Deployed addresses updated in:", addressesPath);

  // Export ABI
  exportABI("ModelMarket");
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
