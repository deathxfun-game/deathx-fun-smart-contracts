# DeathXFun Token (DXF) Deployment Guide

## Overview

The DeathXFun Token (DXF) is an ERC20 token designed for the DeathX Fun gaming ecosystem. It includes advanced features for gaming platforms such as minting privileges, pause functionality with whitelist, and anti-whale mechanisms.

## Token Features

### Core Features
- **Name**: DeathXFun
- **Symbol**: DXF  
- **Decimals**: 18 (standard ERC20)
- **Standard**: ERC20 compliant

### Advanced Features
- **Ownable**: Owner can manage minters and whitelist
- **Pausable**: Contract can be paused, but whitelisted addresses can still transfer
- **Minter Role**: Designated addresses can mint new tokens
- **Whitelist**: Addresses that can transfer even when contract is paused
- **Burn**: Token holders can burn their tokens
- **Anti-Whale**: Optional maximum transfer limit (can be disabled)

## Contract Architecture

```
DeathXFunToken
├── ERC20 (OpenZeppelin)
├── Ownable (OpenZeppelin) 
└── Pausable (OpenZeppelin)
```

### Key State Variables
- `mapping(address => bool) public minters` - Addresses with minting privileges
- `mapping(address => bool) public whitelist` - Addresses exempt from pause restrictions
- `uint256 public maxTransferAmount` - Maximum transfer amount per transaction
- `bool public maxTransferEnabled` - Whether max transfer limit is active

## Deployment

### Prerequisites
1. Node.js and npm installed
2. Hardhat configured
3. Network configuration in `hardhat.config.js`
4. Sufficient native tokens for gas fees

### Deployment Steps

1. **Compile the contracts**:
   ```bash
   npx hardhat compile
   ```

2. **Run tests**:
   ```bash
   npx hardhat test test/DeathXFunToken.test.js
   ```

3. **Deploy to testnet** (BSC Testnet example):
   ```bash
   npx hardhat run scripts/deploy-token.js --network bscTestnet
   ```

4. **Deploy to mainnet** (BSC Mainnet example):
   ```bash
   npx hardhat run scripts/deploy-token.js --network bscMainnet
   ```

### Deployment Parameters

The deployment script accepts these parameters (modify in `deploy-token.js`):

```javascript
const INITIAL_OWNER = "0x..."; // Address that will own the contract
const INITIAL_SUPPLY = 1000000; // Initial token supply (in tokens, not wei)
```

### Post-Deployment Configuration

After deployment, the contract owner can:

1. **Add Minters**:
   ```solidity
   addMinter(address minter)
   ```

2. **Manage Whitelist**:
   ```solidity
   addToWhitelist(address account)
   addToWhitelistBatch(address[] accounts)
   removeFromWhitelist(address account)
   ```

3. **Configure Anti-Whale**:
   ```solidity
   setMaxTransferAmount(uint256 amount)
   setMaxTransferEnabled(bool enabled)
   ```

4. **Emergency Controls**:
   ```solidity
   pause() / unpause()
   ```

## Function Reference

### Owner Functions

| Function | Description | Access |
|----------|-------------|---------|
| `addMinter(address)` | Add minting privileges to address | Owner |
| `removeMinter(address)` | Remove minting privileges | Owner |
| `addToWhitelist(address)` | Add address to pause whitelist | Owner |
| `removeFromWhitelist(address)` | Remove from whitelist | Owner |
| `addToWhitelistBatch(address[])` | Batch add to whitelist | Owner |
| `setMaxTransferAmount(uint256)` | Set max transfer limit | Owner |
| `setMaxTransferEnabled(bool)` | Toggle max transfer limit | Owner |
| `pause()` | Pause all transfers (except whitelisted) | Owner |
| `unpause()` | Resume normal operation | Owner |

### Minter Functions

| Function | Description | Access |
|----------|-------------|---------|
| `mint(address, uint256)` | Mint tokens to address | Minters |

### Public Functions

| Function | Description | Access |
|----------|-------------|---------|
| `burn(uint256)` | Burn caller's tokens | Anyone |
| `transfer(address, uint256)` | Transfer tokens | Anyone |
| `transferFrom(address, address, uint256)` | Transfer on behalf | Anyone |
| `approve(address, uint256)` | Approve spending | Anyone |

### View Functions

| Function | Description | Returns |
|----------|-------------|---------|
| `isMinter(address)` | Check if address is minter | bool |
| `isWhitelisted(address)` | Check if address is whitelisted | bool |
| `maxTransferAmount()` | Get max transfer limit | uint256 |
| `maxTransferEnabled()` | Check if limit is active | bool |
| `paused()` | Check if contract is paused | bool |
| `version()` | Get contract version | string |

## Security Considerations

### Access Control
- Contract uses OpenZeppelin's `Ownable` for admin functions
- Minting is restricted to designated minter addresses
- Emergency pause can be triggered by owner only

### Transfer Restrictions
- When paused, only whitelisted addresses can transfer
- Anti-whale mechanism prevents large transfers (configurable)
- Standard ERC20 protections against zero address transfers

### Upgrade Path
- Contract is **not upgradeable** for security and simplicity
- All functionality is contained in the deployment contract
- Changes require new deployment and migration

## Testing

### Test Coverage
The test suite covers:
- Deployment and initialization
- Minter role management
- Whitelist management  
- Minting functionality
- Burning functionality
- Pause/unpause mechanisms
- Anti-whale restrictions
- Standard ERC20 functionality
- Edge cases and error conditions

### Running Tests
```bash
# Run all tests
npx hardhat test

# Run specific test file
npx hardhat test test/DeathXFunToken.test.js

# Run with gas reporting
REPORT_GAS=true npx hardhat test

# Run with coverage
npx hardhat coverage
```

## Integration with DeathX Fun Game

### Game Rewards
The token can be used for:
- Player rewards for winning games
- Loyalty bonuses for frequent players
- Tournament prizes
- Staking rewards

### Minting Strategy
Recommended minter addresses:
- Game backend server (for automatic rewards)
- Treasury wallet (for manual distributions)
- Vesting contracts (for team/investor tokens)

### Pause Scenarios
The pause function can be used during:
- Security incidents
- Major upgrades
- Regulatory compliance

Whitelisted addresses during pause:
- DEX liquidity pools
- Bridge contracts
- Treasury operations

## Gas Optimization

### Deployment Cost
- Estimated gas: ~2,500,000 gas
- BSC Mainnet cost: ~$5-15 (depending on gas price)

### Function Costs
- `transfer()`: ~65,000 gas
- `mint()`: ~70,000 gas
- `addToWhitelist()`: ~45,000 gas
- `pause()/unpause()`: ~30,000 gas

## Verification

After deployment, verify the contract on the block explorer:

### BSC Testnet
```bash
npx hardhat verify --network bscTestnet CONTRACT_ADDRESS "INITIAL_OWNER" "INITIAL_SUPPLY"
```

### BSC Mainnet
```bash
npx hardhat verify --network bscMainnet CONTRACT_ADDRESS "INITIAL_OWNER" "INITIAL_SUPPLY"
```

## Example Deployment Output

```
Deploying DeathXFun Token...
Deploying contracts with account: 0x1234...
Account balance: 0.1 BNB

Deploying DeathXFunToken with parameters:
- Initial Owner: 0x1234...
- Initial Supply: 1000000 tokens

✅ DeathXFunToken deployed to: 0x5678...

📋 Initial Contract State:
- Name: DeathXFun
- Symbol: DXF
- Decimals: 18
- Total Supply: 1000000.0 DXF
- Owner: 0x1234...
- Is Paused: false
- Max Transfer Enabled: true
- Max Transfer Amount: 1000000.0 DXF
- Owner Balance: 1000000.0 DXF
- Owner is Minter: true
- Owner is Whitelisted: true
```

## Troubleshooting

### Common Issues

1. **"Insufficient funds"**
   - Ensure deployer has enough native tokens for gas

2. **"Nonce too high"**
   - Reset account nonce in MetaMask or wallet

3. **"Contract size exceeds limit"**
   - Contract should be within size limits, check compilation

4. **Verification fails**
   - Ensure constructor parameters match exactly
   - Wait a few minutes after deployment before verifying

### Support
For technical issues or questions:
1. Check the test suite for usage examples
2. Review OpenZeppelin documentation for inherited contracts
3. Contact the development team for project-specific questions