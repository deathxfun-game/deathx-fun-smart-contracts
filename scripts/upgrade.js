const { ethers, upgrades } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("🔄 Starting contract upgrade...");
  
  // Get network info
  const network = await ethers.provider.getNetwork();
  console.log(`📡 Network: ${network.name} (chainId: ${network.chainId})`);
  
  // Load deployment info
  const deploymentFile = path.join(__dirname, "../deployments", `${network.name}.json`);
  
  if (!fs.existsSync(deploymentFile)) {
    throw new Error(`❌ Deployment file not found: ${deploymentFile}`);
  }
  
  const deploymentInfo = JSON.parse(fs.readFileSync(deploymentFile, 'utf8'));
  const proxyAddress = deploymentInfo.contractAddress;
  
  console.log(`📍 Proxy address: ${proxyAddress}`);
  
  // Get deployer account
  const [deployer] = await ethers.getSigners();
  console.log(`👤 Upgrading with account: ${deployer.address}`);
  
  // Check deployer balance
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`💰 Account balance: ${ethers.formatEther(balance)} ETH`);
  
  // Get the new contract factory
  console.log("🏭 Getting new contract factory...");
  const DeathFunV2 = await ethers.getContractFactory("DeathFun"); // or DeathFunV2 if you have a new version
  
  // Upgrade the contract
  console.log("⏳ Upgrading contract...");
  const upgraded = await upgrades.upgradeProxy(proxyAddress, DeathFunV2);
  
  await upgraded.waitForDeployment();
  const newImplementationAddress = await upgrades.erc1967.getImplementationAddress(proxyAddress);
  
  console.log("✅ Contract upgraded successfully!");
  console.log(`📍 Proxy address (unchanged): ${proxyAddress}`);
  console.log(`🔄 New implementation address: ${newImplementationAddress}`);
  
  // Verify the upgrade worked
  console.log("🔍 Verifying upgrade...");
  const contract = DeathFunV2.attach(proxyAddress);
  
  try {
    const owner = await contract.owner();
    const messagePrefix = await contract.messagePrefix();
    const gameCounter = await contract.gameCounter();
    
    console.log("📊 Contract state after upgrade:");
    console.log(`👑 Owner: ${owner}`);
    console.log(`🏷️  Message Prefix: ${messagePrefix}`);
    console.log(`🎯 Game Counter: ${gameCounter}`);
  } catch (error) {
    console.error("❌ Error verifying upgraded contract:", error.message);
    throw error;
  }
  
  // Update deployment info
  const updatedDeploymentInfo = {
    ...deploymentInfo,
    implementationAddress: newImplementationAddress,
    upgradedAt: new Date().toISOString(),
    upgradeBlockNumber: await ethers.provider.getBlockNumber(),
    upgrader: deployer.address
  };
  
  // Save updated deployment info
  fs.writeFileSync(deploymentFile, JSON.stringify(updatedDeploymentInfo, null, 2));
  console.log(`💾 Updated deployment info saved to: ${deploymentFile}`);
  
  console.log("\n📋 Upgrade Summary:");
  console.log("=".repeat(50));
  console.log(`Network: ${network.name}`);
  console.log(`Proxy: ${proxyAddress}`);
  console.log(`New Implementation: ${newImplementationAddress}`);
  console.log(`Upgrader: ${deployer.address}`);
  console.log("=".repeat(50));
  
  console.log("\n🎯 Next steps:");
  console.log("1. Verify the new implementation on BSCScan if needed");
  console.log("2. Test the upgraded contract functionality");
  console.log("3. Update any external services that depend on the contract");
  
  return {
    proxyAddress,
    implementationAddress: newImplementationAddress,
    contract: upgraded
  };
}

// Execute upgrade
if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("❌ Upgrade failed:", error);
      process.exit(1);
    });
}

module.exports = main;