const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("🎮 DeathFun Contract Interaction Script");
  
  // Get network info
  const network = await ethers.provider.getNetwork();
  console.log(`📡 Network: ${network.name} (chainId: ${network.chainId})`);
  
  // Load deployment info
  const deploymentFile = path.join(__dirname, "../deployments", `${network.name}.json`);
  
  if (!fs.existsSync(deploymentFile)) {
    throw new Error(`❌ Deployment file not found: ${deploymentFile}`);
  }
  
  const deploymentInfo = JSON.parse(fs.readFileSync(deploymentFile, 'utf8'));
  const contractAddress = deploymentInfo.contractAddress;
  
  // Get contract instance
  const DeathFun = await ethers.getContractFactory("DeathFun");
  const deathFun = DeathFun.attach(contractAddress);
  
  console.log(`📍 Contract address: ${contractAddress}`);
  
  // Get account info
  const [signer] = await ethers.getSigners();
  console.log(`👤 Interacting with account: ${signer.address}`);
  
  const balance = await ethers.provider.getBalance(signer.address);
  console.log(`💰 Account balance: ${ethers.formatEther(balance)} ETH`);
  
  try {
    // Read contract state
    console.log("\n📊 Contract State:");
    console.log("=".repeat(40));
    
    const owner = await deathFun.owner();
    console.log(`👑 Owner: ${owner}`);
    
    const messagePrefix = await deathFun.messagePrefix();
    console.log(`🏷️  Message Prefix: ${messagePrefix}`);
    
    const gameCounter = await deathFun.gameCounter();
    console.log(`🎯 Game Counter: ${gameCounter}`);
    
    const isAdmin = await deathFun.isAdmin(signer.address);
    console.log(`👤 Signer is admin: ${isAdmin}`);
    
    const contractBalance = await ethers.provider.getBalance(contractAddress);
    console.log(`💎 Contract balance: ${ethers.formatEther(contractBalance)} ETH`);
    
    // Example: Add admin (only if owner)
    if (owner.toLowerCase() === signer.address.toLowerCase()) {
      console.log("\n🔧 Admin Operations:");
      console.log("=".repeat(40));
      
      // Check if we need to add ourselves as admin
      if (!isAdmin) {
        console.log("⏳ Adding deployer as admin...");
        const tx = await deathFun.addAdmin(signer.address);
        await tx.wait();
        console.log("✅ Added deployer as admin");
      } else {
        console.log("ℹ️  Deployer is already an admin");
      }
    }
    
    // Example game creation (commented out - requires proper signature)
    /*
    console.log("\n🎮 Example Game Creation:");
    console.log("=".repeat(40));
    
    const preliminaryGameId = "test-game-123";
    const gameSeedHash = ethers.keccak256(ethers.toUtf8Bytes("test-seed"));
    const algoVersion = "v1";
    const gameConfig = JSON.stringify([{tiles: 3}, {tiles: 4}, {tiles: 5}]);
    const deadline = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now
    
    // Note: In real usage, this signature would come from your backend
    const serverSignature = "0x"; // Placeholder
    
    const betAmount = ethers.parseEther("0.01");
    
    console.log(`Game ID: ${preliminaryGameId}`);
    console.log(`Bet Amount: ${ethers.formatEther(betAmount)} ETH`);
    
    // Uncomment to test (requires valid signature):
    // const tx = await deathFun.createGame(
    //   preliminaryGameId,
    //   gameSeedHash,
    //   algoVersion,
    //   gameConfig,
    //   deadline,
    //   serverSignature,
    //   { value: betAmount }
    // );
    // await tx.wait();
    // console.log("✅ Game created successfully!");
    */
    
  } catch (error) {
    console.error("❌ Error interacting with contract:", error.message);
    throw error;
  }
  
  console.log("\n✅ Contract interaction completed!");
}

// Execute interaction
if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("❌ Interaction failed:", error);
      process.exit(1);
    });
}

module.exports = main;