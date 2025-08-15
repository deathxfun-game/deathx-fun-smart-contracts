const { ethers, run } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("🔍 Starting contract verification...");
  
  // Get network info
  const network = await ethers.provider.getNetwork();
  console.log(`📡 Network: ${network.name} (chainId: ${network.chainId})`);
  
  // Load deployment info
  const deploymentFile = path.join(__dirname, "../deployments", `${network.name}.json`);
  
  if (!fs.existsSync(deploymentFile)) {
    throw new Error(`❌ Deployment file not found: ${deploymentFile}`);
  }
  
  const deploymentInfo = JSON.parse(fs.readFileSync(deploymentFile, 'utf8'));
  console.log(`📄 Loaded deployment info for contract: ${deploymentInfo.contractAddress}`);
  
  try {
    console.log("⏳ Verifying contract on block explorer...");
    
    await run("verify:verify", {
      address: deploymentInfo.contractAddress,
      constructorArguments: [], // Proxy contracts don't have constructor args
      contract: "contracts/DeathFun.sol:DeathFun"
    });
    
    console.log("✅ Contract verified successfully!");
    console.log(`🔗 View on explorer: https://${getExplorerUrl(network.chainId)}/address/${deploymentInfo.contractAddress}`);
    
  } catch (error) {
    if (error.message.toLowerCase().includes("already verified")) {
      console.log("ℹ️  Contract is already verified!");
    } else {
      console.error("❌ Verification failed:", error.message);
      throw error;
    }
  }
}

function getExplorerUrl(chainId) {
  switch (chainId.toString()) {
    case "56": // BSC Mainnet
      return "bscscan.com";
    case "97": // BSC Testnet
      return "testnet.bscscan.com";
    case "11155111": // Sepolia
      return "sepolia.etherscan.io";
    default:
      return "etherscan.io";
  }
}

// Execute verification
if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("❌ Verification failed:", error);
      process.exit(1);
    });
}

module.exports = main;