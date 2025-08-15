const { ethers, upgrades } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("🚀 Starting DeathFun contract deployment...");
  
  // Get network info
  const network = await ethers.provider.getNetwork();
  console.log(`📡 Deploying to network: ${network.name} (chainId: ${network.chainId})`);
  
  // Get deployer account
  const [deployer] = await ethers.getSigners();
  console.log(`👤 Deploying with account: ${deployer.address}`);
  
  // Check deployer balance
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`💰 Account balance: ${ethers.formatEther(balance)} ETH`);
  
  if (balance === 0n) {
    throw new Error("❌ Deployer account has no funds!");
  }

  // Contract parameters
  const messagePrefix = "DeathFunBSC";
  const dxfTokenAddress = process.env.DXF_TOKEN_ADDRESS;
  const dxfBuyBackAddress = process.env.DXF_BUYBACK_ADDRESS;
  
  console.log("📄 Contract parameters:");
  console.log(`   Message Prefix: ${messagePrefix}`);
  console.log(`   DXF Token Address: ${dxfTokenAddress}`);
  console.log(`   DXF BuyBack Address: ${dxfBuyBackAddress}`);
  
  // Get contract factory
  console.log("🏭 Getting contract factory...");
  const DeathFun = await ethers.getContractFactory("DeathFun");
  
  // Deploy upgradeable contract
  console.log("⏳ Deploying upgradeable contract...");
  const deathFun = await upgrades.deployProxy(
    DeathFun,
    [messagePrefix, dxfTokenAddress, dxfBuyBackAddress],
    {
      initializer: "initialize",
      kind: "uups"
    }
  );
  
  await deathFun.waitForDeployment();
  const contractAddress = await deathFun.getAddress();
  
  console.log("✅ DeathFun contract deployed successfully!");
  console.log(`📍 Contract address: ${contractAddress}`);
  console.log(`👑 Owner: ${await deathFun.owner()}`);
  console.log(`🏷️  Message prefix: ${await deathFun.messagePrefix()}`);
  console.log(`🔄 Auto buy-back contract: ${await deathFun.autoBuyBack()}`);
  
  // Save deployment info
  const deploymentInfo = {
    network: network.name,
    chainId: network.chainId.toString(),
    contractAddress: contractAddress,
    deployer: deployer.address,
    messagePrefix: messagePrefix,
    dxfTokenAddress: dxfTokenAddress,
    dxfBuyBackAddress: dxfBuyBackAddress,
    deployedAt: new Date().toISOString(),
    blockNumber: await ethers.provider.getBlockNumber(),
    txHash: deathFun.deploymentTransaction()?.hash
  };
  
  // Create deployments directory if it doesn't exist
  const deploymentsDir = path.join(__dirname, "../deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }
  
  // Save deployment info to file
  const deploymentFile = path.join(deploymentsDir, `${network.name}.json`);
  fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
  console.log(`💾 Deployment info saved to: ${deploymentFile}`);
  
  // Additional setup for mainnet deployments
  if (network.chainId === 56n || network.chainId === 97n) { // BSC mainnet or testnet
    console.log("\n🔧 Performing additional setup for BSC...");
    
    // Add deployer as admin (should already be done in initializer, but double-check)
    const isAdmin = await deathFun.isAdmin(deployer.address);
    console.log(`👤 Deployer is admin: ${isAdmin}`);
    
    if (!isAdmin) {
      console.log("⏳ Adding deployer as admin...");
      const tx = await deathFun.addAdmin(deployer.address);
      await tx.wait();
      console.log("✅ Deployer added as admin");
    }
  }
  
  console.log("\n📋 Deployment Summary:");
  console.log("=".repeat(50));
  console.log(`Network: ${network.name}`);
  console.log(`Chain ID: ${network.chainId}`);
  console.log(`Contract: ${contractAddress}`);
  console.log(`Deployer: ${deployer.address}`);
  console.log(`Gas Used: Check transaction for details`);
  console.log("=".repeat(50));
  
  console.log("\n🎯 Next steps:");
  console.log("1. Verify the contract on BSCScan (run: npm run verify:bsc)");
  console.log("2. Update frontend environment variables with contract address");
  console.log("3. Update backend environment variables with contract address");
  console.log("4. Fund the contract with initial liquidity if needed");
  console.log("5. Add additional admin addresses if required");
  
  return {
    contract: deathFun,
    address: contractAddress,
    deploymentInfo
  };
}

// Execute deployment
if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("❌ Deployment failed:", error);
      process.exit(1);
    });
}

module.exports = main;