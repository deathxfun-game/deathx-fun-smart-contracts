const { ethers, run } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("🔍 Starting DXFAutoBuyBack contract verification...");
  
  // Get network info
  const network = await ethers.provider.getNetwork();
  console.log(`📡 Network: ${network.name} (chainId: ${network.chainId})`);
  
  // Load deployment info
  const deploymentFile = path.join(__dirname, "../deployments", `${network.name}-buyback.json`);
  
  if (!fs.existsSync(deploymentFile)) {
    throw new Error(`❌ Deployment file not found: ${deploymentFile}`);
  }
  
  const deploymentInfo = JSON.parse(fs.readFileSync(deploymentFile, 'utf8'));
  console.log(`📄 Loaded deployment info for contract: ${deploymentInfo.contractAddress}`);
  
  // Constructor arguments for DXFAutoBuyBack
  const constructorArgs = [
    deploymentInfo.recipient,
    deploymentInfo.router
  ];
  
  console.log("📝 Constructor arguments:");
  console.log(`   Recipient: ${constructorArgs[0]}`);
  console.log(`   Router: ${constructorArgs[1]}`);
  
  try {
    console.log("⏳ Verifying contract on block explorer...");
    
    await run("verify:verify", {
      address: deploymentInfo.contractAddress,
      constructorArguments: constructorArgs,
      contract: "contracts/DXFAutoBuyBack.sol:DXFAutoBuyBack"
    });
    
    console.log("✅ Contract verified successfully!");
    console.log(`🔗 View on explorer: https://${getExplorerUrl(network.chainId)}/address/${deploymentInfo.contractAddress}`);
    
    // Additional verification info
    console.log("\n📋 Verification Summary:");
    console.log("=".repeat(50));
    console.log(`Network: ${network.name}`);
    console.log(`Contract Address: ${deploymentInfo.contractAddress}`);
    console.log(`Constructor Args: [${constructorArgs.join(', ')}]`);
    console.log(`Explorer URL: https://${getExplorerUrl(network.chainId)}/address/${deploymentInfo.contractAddress}`);
    console.log("=".repeat(50));
    
  } catch (error) {
    if (error.message.toLowerCase().includes("already verified")) {
      console.log("ℹ️  Contract is already verified!");
      console.log(`🔗 View on explorer: https://${getExplorerUrl(network.chainId)}/address/${deploymentInfo.contractAddress}`);
    } else {
      console.error("❌ Verification failed:", error.message);
      
      // Provide helpful debugging info
      console.log("\n🔧 Debugging information:");
      console.log(`Contract Address: ${deploymentInfo.contractAddress}`);
      console.log(`Network: ${network.name}`);
      console.log(`Chain ID: ${network.chainId}`);
      console.log(`Constructor Args: [${constructorArgs.join(', ')}]`);
      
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
    case "1": // Ethereum Mainnet
      return "etherscan.io";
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