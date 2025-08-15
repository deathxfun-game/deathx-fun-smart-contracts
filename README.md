# Death Fun Smart Contracts

Smart contracts for the Death Fun provably fair gaming platform on BSC (Binance Smart Chain).

## Overview

The DeathFun smart contract implements a provably fair gaming system where players navigate through tile grids to maximize their winnings. The contract uses cryptographic signatures to ensure game integrity and prevent manipulation.

## Features

- **Upgradeable Contract**: Uses OpenZeppelin's upgradeable pattern
- **Provably Fair**: Cryptographic verification of game outcomes
- **Admin Management**: Multi-admin system with role-based permissions
- **Secure Payouts**: Reentrancy protection and secure fund management
- **Event Logging**: Comprehensive event emission for transparency

## Contract Architecture

### Main Components

1. **Game Management**: Create, track, and manage games on-chain
2. **Signature Verification**: Server-signed operations for critical actions
3. **Payout System**: Secure ETH transfers with proper accounting
4. **Admin System**: Role-based access control for privileged operations

### Key Functions

- `createGame()`: Creates a new game with server signature
- `cashOut()`: Processes player cash-outs with validation
- `markGameAsLost()`: Marks games as lost when death tiles are hit
- `withdrawFunds()`: Owner fund withdrawal functionality
- `payReferral()`: Admin referral payment system

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your private key and API keys
```

Required environment variables:
- `PRIVATE_KEY`: Deployment wallet private key
- `BSCSCAN_API_KEY`: BSCScan API key for verification
- `REPORT_GAS`: Set to `true` for gas reporting

### 3. Compile Contracts

```bash
npm run compile
```

### 4. Run Tests

```bash
npm run test
```

## Deployment

### BSC Testnet Deployment

```bash
# Deploy to BSC testnet
npm run deploy:bsc-testnet

# Verify on BSCScan
npm run verify:bsc-testnet
```

### BSC Mainnet Deployment

```bash
# Deploy to BSC mainnet
npm run deploy:bsc

# Verify on BSCScan
npm run verify:bsc
```

### Local Development

```bash
# Start local Hardhat node
npm run node

# Deploy to local network (in another terminal)
npm run deploy:localhost
```

## Contract Interaction

### Basic Interaction

```bash
# Interact with deployed contract
npm run interact:bsc-testnet
```

### Contract Upgrade

```bash
# Upgrade contract (only owner)
npm run upgrade:bsc-testnet
```

## Network Configuration

### BSC Mainnet
- **Chain ID**: 56
- **RPC URL**: https://bsc-dataseed1.binance.org
- **Explorer**: https://bscscan.com

### BSC Testnet
- **Chain ID**: 97
- **RPC URL**: https://data-seed-prebsc-1-s1.binance.org:8545
- **Explorer**: https://testnet.bscscan.com

## Security Features

### Signature Verification

All critical operations require server signatures from authorized admins:

```solidity
function createGame(
    string calldata preliminaryGameId,
    bytes32 gameSeedHash,
    string calldata algoVersion,
    string calldata gameConfig,
    uint256 deadline,
    bytes calldata serverSignature
) external payable
```

### Reentrancy Protection

All external calls are protected against reentrancy attacks using OpenZeppelin's `ReentrancyGuard`.

### Access Control

- **Owner**: Can add/remove admins, withdraw funds, upgrade contract
- **Admins**: Can process cash-outs and mark games as lost
- **Players**: Can create games with valid signatures

## Game Flow

1. **Game Creation**: Player calls `createGame()` with server signature
2. **Gameplay**: Off-chain moves validated by backend
3. **Game End**: Either cash-out via `cashOut()` or loss via `markGameAsLost()`
4. **Verification**: Players can verify game fairness using revealed seeds

## Testing

The test suite covers:

- Contract deployment and initialization
- Admin management functionality
- Game creation with signature verification
- Cash-out and loss marking processes
- Fund management and security features

Run tests with:

```bash
npm run test
```

## Gas Optimization

The contract is optimized for gas efficiency:

- Struct packing for storage optimization
- Minimal external calls
- Efficient signature verification
- Batch operations where possible

## Deployment Info

Deployment information is automatically saved to `deployments/` directory:

```json
{
  "network": "bscTestnet",
  "chainId": "97",
  "contractAddress": "0x...",
  "deployer": "0x...",
  "messagePrefix": "DeathFun",
  "deployedAt": "2023-...",
  "blockNumber": 12345
}
```

## Verification

Contract verification on BSCScan is automated:

```bash
npm run verify:bsc-testnet
```

## Support

For issues and questions:

1. Check the [Hardhat documentation](https://hardhat.org/docs)
2. Review OpenZeppelin's [upgradeable contracts guide](https://docs.openzeppelin.com/upgrades-plugins/1.x/)
3. Consult BSC [developer documentation](https://docs.bnbchain.org/)

## License

MIT License - see LICENSE file for details.