# DeathFun Contract Upgrade Guide

This guide explains how to upgrade the DeathFun contract and initialize the DXF token integration.

## Prerequisites

1. **Deployed DXF Token**: Make sure you have deployed the DeathXFunToken contract first
2. **Existing DeathFun Proxy**: You should have an existing UUPS proxy for DeathFun
3. **Owner Access**: You need to be the owner of both contracts
4. **Network Configuration**: Hardhat network configuration for your target network

## Upgrade Process

### Step 1: Deploy DXF Token (if not already deployed)

```bash
npx hardhat run scripts/deploy-token.js --network <your-network>
```

Save the deployed token address for the next steps.

### Step 2: Upgrade DeathFun Contract

```bash
# Method A: Using command line arguments
npx hardhat run scripts/upgrade-deathfun.js --network <your-network> <proxy-address> <dxf-token-address>

# Method B: Using environment variables
export DEATHFUN_PROXY_ADDRESS=0x1234...
export DXF_TOKEN_ADDRESS=0x5678...
npx hardhat run scripts/upgrade-deathfun.js --network <your-network>
```

This script will:
- Upgrade the DeathFun contract implementation
- Attempt to set the DXF token address (if setter function is available)
- Verify the upgrade was successful

### Step 3: Complete DXF Integration Setup

```bash
# Method A: Using command line arguments
npx hardhat run scripts/setup-dxf-integration.js --network <your-network> <proxy-address> <dxf-token-address>

# Method B: Using environment variables (if already set)
npx hardhat run scripts/setup-dxf-integration.js --network <your-network>
```

This script will:
- Set the DXF token address in DeathFun contract (if needed)
- Add DeathFun contract as a minter on the DXF token
- Verify the complete integration
- Test reward calculations

### Step 4: Verify Contracts on Block Explorer

```bash
# Verify DXF Token
npx hardhat run scripts/verify-token.js --network <your-network> <dxf-token-address>

# Verify DeathFun implementation (use the new implementation address from upgrade output)
npx hardhat verify --network <your-network> <new-implementation-address>
```

## Manual Verification

After running the scripts, manually verify the setup:

### 1. Check DXF Token Address in DeathFun

```javascript
const deathFun = await ethers.getContractAt("DeathFun", PROXY_ADDRESS);
const dxfTokenAddress = await deathFun.dxfToken();
console.log("DXF Token Address:", dxfTokenAddress);
```

### 2. Check Minting Privileges

```javascript
const dxfToken = await ethers.getContractAt("DeathXFunToken", DXF_TOKEN_ADDRESS);
const isMinter = await dxfToken.isMinter(PROXY_ADDRESS);
console.log("DeathFun is minter:", isMinter);
```

### 3. Test Reward Calculation

```javascript
const potentialPayout = ethers.parseEther("1"); // 1 BNB
const expectedReward = await deathFun.calculateRewardAmount(potentialPayout);
console.log("1 BNB payout →", ethers.formatEther(expectedReward), "DXF");
```

## Key Functions Added

### setDXFToken(address _dxfToken)
- **Purpose**: Allows owner to set/update the DXF token address
- **Access**: Owner only
- **Usage**: For upgrades or corrections

```solidity
function setDXFToken(address _dxfToken) external onlyOwner {
    require(_dxfToken != address(0), "Invalid DXF token address");
    dxfToken = IDXF(_dxfToken);
}
```

## Reward System Overview

After the upgrade, the reward system works as follows:

1. **Reward Calculation**: Based on potential payout amount (not bet amount)
2. **Initial Ratio**: 10,000 DXF per BNB potential payout
3. **Halving Mechanism**: Ratio halves every 100M DXF minted
4. **Maximum Rewards**: 900M DXF tokens can be minted as rewards
5. **Precision**: All calculations use 18 decimal places (wei)

### Example Reward Calculations

```javascript
// At initial ratio (10,000 DXF per BNB)
1 BNB potential payout → 10,000 DXF
0.1 BNB potential payout → 1,000 DXF
0.01 BNB potential payout → 100 DXF

// After 100M DXF minted (first halving)
1 BNB potential payout → 5,000 DXF
0.1 BNB potential payout → 500 DXF

// After 200M DXF minted (second halving)
1 BNB potential payout → 2,500 DXF
0.1 BNB potential payout → 250 DXF
```

## Troubleshooting

### Common Issues

1. **"Already admin" error**: The deployer is automatically added as admin during initialization
2. **"Invalid DXF token address"**: Make sure the DXF token is properly deployed
3. **"Not authorized" error**: Ensure you're using the owner account
4. **Minting fails**: Verify DeathFun has minting privileges on DXF token

### Verification Commands

```bash
# Check contract owner
npx hardhat console --network <your-network>
const deathFun = await ethers.getContractAt("DeathFun", "PROXY_ADDRESS");
await deathFun.owner();

# Check current game counter (should be preserved after upgrade)
await deathFun.gameCounter();

# Check total rewards minted (should be preserved)
await deathFun.totalRewardsMinted();
```

## Post-Upgrade Tasks

1. **Update Frontend/Backend**: Update configuration with new reward parameters
2. **Monitor Events**: Watch for `DXFRewardMinted` events
3. **Test Gameplay**: Create a test game and verify rewards are minted correctly
4. **Update Documentation**: Update API documentation with new reward mechanics

## Security Considerations

- Always test on testnet first
- Verify all contract addresses before executing transactions
- Keep private keys secure during deployment
- Consider using a multisig wallet for production deployments
- Monitor the first few reward mints to ensure correct operation

## Rollback Plan

If issues occur after upgrade:

1. The UUPS proxy allows for additional upgrades
2. You can deploy a new implementation with fixes
3. The proxy address remains the same, preserving game history
4. DXF token minting can be paused if needed using `dxfToken.pause()`

## Support

If you encounter issues during the upgrade process:

1. Check the transaction logs for detailed error messages
2. Verify network connectivity and gas fees
3. Ensure all contract addresses are correct
4. Test the upgrade process on a local fork first