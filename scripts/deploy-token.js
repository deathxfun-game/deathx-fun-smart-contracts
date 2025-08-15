const { ethers, upgrades } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    console.log("🚀 Starting DeathXFun Token deployment...");

    // Get network info
    const network = await ethers.provider.getNetwork();
    console.log(`📡 Deploying to network: ${network.name} (chainId: ${network.chainId})`);

    // Get the deployer account
    const [deployer] = await ethers.getSigners();
    console.log(`👤 Deploying with account: ${deployer.address}`);
    
    // Check deployer balance
    const balance = await ethers.provider.getBalance(deployer.address);
    console.log(`💰 Account balance: ${ethers.formatEther(balance)} ETH`);
    
    if (balance === 0n) {
        throw new Error("❌ Deployer account has no funds!");
    }

    // Get contract factory
    console.log("🏭 Getting contract factory...");
    const DeathXFunToken = await ethers.getContractFactory("DeathXFunToken");
    
    console.log("📄 Contract parameters:");
    console.log("   Initial Owner: deployer");
    console.log("   Initial Supply: 0 tokens");
    console.log("   Max Supply: 1,000,000,000 tokens (1 billion)");

    // Deploy contract
    console.log("⏳ Deploying DeathXFunToken contract...");
    const token = await DeathXFunToken.deploy();
    await token.waitForDeployment();

    const tokenAddress = await token.getAddress();
    console.log("✅ DeathXFunToken deployed successfully!");
    console.log(`📍 Contract address: ${tokenAddress}`);

    // Verify initial state
    console.log("\n📋 Initial Contract State:");
    console.log(`👑 Owner: ${await token.owner()}`);
    console.log(`🏷️  Name: ${await token.name()}`);
    console.log(`🔤 Symbol: ${await token.symbol()}`);
    console.log(`🔢 Decimals: ${await token.decimals()}`);
    console.log(`📊 Total Supply: ${ethers.formatEther(await token.totalSupply())} DXF`);
    console.log(`🎯 Max Supply: ${ethers.formatEther(await token.MAX_SUPPLY())} DXF`);
    console.log(`⏸️  Is Paused: ${await token.paused()}`);
    console.log(`💰 Owner Balance: ${ethers.formatEther(await token.balanceOf(deployer.address))} DXF`);
    console.log(`🔨 Owner is Minter: ${await token.isMinter(deployer.address)}`);
    console.log(`📝 Owner is Whitelisted: ${await token.isWhitelisted(deployer.address)}`);

    // Save deployment info
    const deploymentInfo = {
        network: network.name,
        chainId: network.chainId.toString(),
        contractAddress: tokenAddress,
        deployer: deployer.address,
        owner: deployer.address,
        name: await token.name(),
        symbol: await token.symbol(),
        decimals: (await token.decimals()).toString(),
        initialSupply: "0",
        maxSupply: "1000000000",
        deployedAt: new Date().toISOString(),
        blockNumber: await ethers.provider.getBlockNumber(),
        txHash: token.deploymentTransaction()?.hash,
        version: "1.0.0"
    };
    
    // Create deployments directory if it doesn't exist
    const deploymentsDir = path.join(__dirname, "../deployments");
    if (!fs.existsSync(deploymentsDir)) {
        fs.mkdirSync(deploymentsDir, { recursive: true });
    }
    
    // Save deployment info to file
    const deploymentFile = path.join(deploymentsDir, `${network.name}-token.json`);
    fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
    console.log(`💾 Deployment info saved to: ${deploymentFile}`);

    console.log("\n📋 Deployment Summary:");
    console.log("=".repeat(50));
    console.log(`Network: ${network.name}`);
    console.log(`Chain ID: ${network.chainId}`);
    console.log(`Contract: ${tokenAddress}`);
    console.log(`Deployer: ${deployer.address}`);
    console.log(`Gas Used: Check transaction for details`);
    console.log("=".repeat(50));
    
    console.log("\n🎯 Next Steps:");
    console.log("1. Verify the contract on BSCScan (run: npm run verify-token:bsc)");
    console.log("2. Add additional minters if needed using addMinter()");
    console.log("3. Add addresses to whitelist for pause exemption using addToWhitelist()");
    console.log("4. Update frontend configuration with the token address");
    console.log("5. Test token functionality on testnet before mainnet");

    return {
        contract: token,
        address: tokenAddress,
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