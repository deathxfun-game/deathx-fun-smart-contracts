const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("🚀 Starting DXFAutoBuyBack contract deployment...");
  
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
  const recipient = process.env.DXF_BUYBACK_RECIPIENT || deployer.address;
  const router = process.env.UNIVERSAL_ROUTER_ADDRESS;
  
  if (!router) {
    throw new Error("❌ UNIVERSAL_ROUTER_ADDRESS environment variable is required!");
  }
  
  console.log("📄 Contract parameters:");
  console.log(`   Recipient: ${recipient}`);
  console.log(`   Universal Router: ${router}`);
  
  // Get contract factory
  console.log("🏭 Getting contract factory...");
  const DXFAutoBuyBack = await ethers.getContractFactory("DXFAutoBuyBack");
  
  // Deploy contract
  console.log("⏳ Deploying DXFAutoBuyBack contract...");
  const buyBack = await DXFAutoBuyBack.deploy(recipient, router);
  
  await buyBack.waitForDeployment();
  const contractAddress = await buyBack.getAddress();
  
  console.log("✅ DXFAutoBuyBack contract deployed successfully!");
  console.log(`📍 Contract address: ${contractAddress}`);
  console.log(`👑 Owner: ${await buyBack.owner()}`);
  console.log(`🎯 Recipient: ${await buyBack.recipient()}`);
  console.log(`🔄 Router: ${await buyBack.router()}`);
  console.log(`💰 Batch Amount: ${ethers.formatEther(await buyBack.batchAmount())} BNB`);
  
  // Save deployment info
  const deploymentInfo = {
    network: network.name,
    chainId: network.chainId.toString(),
    contractAddress: contractAddress,
    deployer: deployer.address,
    recipient: recipient,
    router: router,
    batchAmount: "0.1",
    deployedAt: new Date().toISOString(),
    blockNumber: await ethers.provider.getBlockNumber(),
    txHash: buyBack.deploymentTransaction()?.hash
  };
  
  // Create deployments directory if it doesn't exist
  const deploymentsDir = path.join(__dirname, "../deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }
  
  // Save deployment info to file
  const deploymentFile = path.join(deploymentsDir, `${network.name}-buyback.json`);
  fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
  console.log(`💾 Deployment info saved to: ${deploymentFile}`);
  
  // Additional setup for mainnet deployments
  if (network.chainId === 56n || network.chainId === 97n) { // BSC mainnet or testnet
    console.log("\n🔧 Performing additional setup for BSC...");
    
    // Check owner
    const owner = await buyBack.owner();
    console.log(`👤 Contract owner: ${owner}`);
    
    if (owner !== deployer.address) {
      console.log("⚠️  Warning: Contract owner is not the deployer!");
    }
  }
  
  console.log("\n📋 Deployment Summary:");
  console.log("=".repeat(50));
  console.log(`Network: ${network.name}`);
  console.log(`Chain ID: ${network.chainId}`);
  console.log(`Contract: ${contractAddress}`);
  console.log(`Deployer: ${deployer.address}`);
  console.log(`Recipient: ${recipient}`);
  console.log(`Router: ${router}`);
  console.log(`Gas Used: Check transaction for details`);
  console.log("=".repeat(50));
  
  console.log("\n🎯 Next steps:");
  console.log("1. Verify the contract on BSCScan");
  console.log("2. Set the swap path using setSwapPath() with appropriate DEX route");
  console.log("3. Update DeathFun contract with this buy-back address");
  console.log("4. Test the auto buy-back functionality with small amounts");
  console.log("5. Configure batch amount and recipient if needed");
  
  console.log("\n⚠️  Important:");
  console.log("- Set swap path before the contract can process buy-backs");
  console.log("- Ensure the Universal Router address is correct for your network");
  console.log("- Test thoroughly on testnet before mainnet deployment");
  
  return {
    contract: buyBack,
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