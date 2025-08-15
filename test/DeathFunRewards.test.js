const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("DeathFun DXF Rewards Integration", function () {
    let deathFun;
    let dxfToken;
    let owner;
    let player;
    let admin;

    const MESSAGE_PREFIX = "DeathX.Fun";
    const INITIAL_REWARD_RATIO = ethers.parseEther("10000"); // 10,000 DXF per BNB potential payout
    const HALVING_THRESHOLD = ethers.parseEther("100000000"); // 100M DXF
    const MAX_REWARD_MINT = ethers.parseEther("900000000"); // 900M DXF

    beforeEach(async function () {
        [owner, player, admin] = await ethers.getSigners();

        // Deploy DXF Token
        const DeathXFunToken = await ethers.getContractFactory("DeathXFunToken");
        dxfToken = await DeathXFunToken.deploy();
        await dxfToken.waitForDeployment();

        // Deploy DeathFun contract
        const DeathFun = await ethers.getContractFactory("DeathFun");
        deathFun = await ethers.deployContract("DeathFun");
        await deathFun.waitForDeployment();

        // Initialize DeathFun with DXF token address
        await deathFun.initialize(MESSAGE_PREFIX, await dxfToken.getAddress());

        // Add DeathFun as minter to DXF token
        await dxfToken.addMinter(await deathFun.getAddress());

        // Add admin to DeathFun
        await deathFun.addAdmin(admin.address);
    });

    describe("Reward Calculation", function () {
        it("Should calculate correct initial reward ratio", async function () {
            expect(await deathFun.getCurrentRewardRatio()).to.equal(INITIAL_REWARD_RATIO);
        });

        it("Should calculate correct reward amount for 1 BNB potential payout", async function () {
            const potentialPayout = ethers.parseEther("1"); // 1 BNB
            const expectedReward = ethers.parseEther("10000"); // 1 BNB * 10000 DXF/BNB = 10000 DXF
            
            expect(await deathFun.calculateRewardAmount(potentialPayout)).to.equal(expectedReward);
        });

        it("Should calculate correct reward amount for 0.1 BNB potential payout", async function () {
            const potentialPayout = ethers.parseEther("0.1"); // 0.1 BNB
            const expectedReward = ethers.parseEther("1000"); // 0.1 BNB * 10000 DXF/BNB = 1000 DXF
            
            expect(await deathFun.calculateRewardAmount(potentialPayout)).to.equal(expectedReward);
        });
    });

    describe("Reward Minting on Game Loss", function () {
        it("Should mint DXF rewards when player loses", async function () {
            const betAmount = ethers.parseEther("0.01"); // 0.01 BNB
            const potentialPayout = ethers.parseEther("0.02"); // 0.02 BNB potential payout
            const expectedReward = ethers.parseEther("200"); // 0.02 BNB * 10000 DXF/BNB = 200 DXF

            // Create a game
            const preliminaryGameId = "test-game-1";
            const gameSeedHash = ethers.keccak256(ethers.toUtf8Bytes("test-seed"));
            const algoVersion = "v1.0";
            const gameConfig = '{"rows": 10}';
            const deadline = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now

            // Create signature for game creation
            const messageHash = ethers.keccak256(
                ethers.AbiCoder.defaultAbiCoder().encode(
                    ["string", "string", "bytes32", "string", "string", "address", "uint256", "uint256"],
                    [`${MESSAGE_PREFIX}:createGame`, preliminaryGameId, gameSeedHash, algoVersion, gameConfig, player.address, betAmount, deadline]
                )
            );
            const signature = await admin.signMessage(ethers.getBytes(messageHash));

            // Create game
            await deathFun.connect(player).createGame(
                preliminaryGameId,
                gameSeedHash,
                algoVersion,
                gameConfig,
                deadline,
                signature,
                { value: betAmount }
            );

            const onChainGameId = await deathFun.getOnChainGameId(preliminaryGameId);

            // Mark game as lost (admin can do this without signature)
            await expect(deathFun.connect(admin).markGameAsLost(
                onChainGameId,
                '{"moves": [], "hitDeathTile": true}',
                "revealed-seed",
                potentialPayout, // potential payout amount
                0, // deadline (not used when called by admin)
                "0x" // empty signature (not used when called by admin)
            ))
            .to.emit(deathFun, "DXFRewardMinted")
            .withArgs(onChainGameId, player.address, potentialPayout, expectedReward, INITIAL_REWARD_RATIO);

            // Check player's DXF balance
            expect(await dxfToken.balanceOf(player.address)).to.equal(expectedReward);

            // Check total rewards minted
            expect(await deathFun.totalRewardsMinted()).to.equal(expectedReward);
        });

        it("Should not mint rewards when max limit reached", async function () {
            // Set total rewards minted to max
            await deathFun.setTotalRewardsMinted(MAX_REWARD_MINT);

            const potentialPayout = ethers.parseEther("1"); // 1 BNB potential payout
            
            // Should return 0 reward
            expect(await deathFun.calculateRewardAmount(potentialPayout)).to.equal(0);
        });

        it("Should cap rewards when approaching max limit", async function () {
            // Set total rewards minted close to max (but not beyond many halving thresholds)
            const nearMaxAmount = ethers.parseEther("99950000"); // 99.95M DXF (just under first halving)
            await deathFun.setTotalRewardsMinted(nearMaxAmount);

            // At this level, ratio is still 10,000 DXF per BNB potential payout
            const currentRatio = await deathFun.getCurrentRewardRatio();
            expect(currentRatio).to.equal(INITIAL_REWARD_RATIO);

            // Potential payout amount that would normally give more than remaining limit
            const potentialPayout = ethers.parseEther("0.001"); // 0.001 BNB potential payout (would give 10 DXF)
            const calculatedReward = await deathFun.calculateRewardAmount(potentialPayout);
            const remainingLimit = MAX_REWARD_MINT - nearMaxAmount; // Should be 50k DXF
            
            // But since 0.001 BNB potential payout * 10000 = 10 DXF, which is less than remaining 50k,
            // it should return the full calculated amount
            const expectedReward = ethers.parseEther("10"); // 0.001 BNB * 10000 DXF/BNB = 10 DXF
            expect(calculatedReward).to.equal(expectedReward);
        });

        it("Should actually cap rewards when bet would exceed MAX_REWARD_MINT limit", async function () {
            // Set total rewards very close to MAX_REWARD_MINT (900M) - only 1000 DXF left
            const almostMax = MAX_REWARD_MINT - ethers.parseEther("1000");
            await deathFun.setTotalRewardsMinted(almostMax);

            // At this level (899M), we've had many halvings: 899M / 100M = 8.99 ≈ 8 halvings
            // So ratio = 10000 * 10^18 >> 8 = 39.0625 * 10^18 DXF per BNB potential payout
            const currentRatio = await deathFun.getCurrentRewardRatio();
            expect(currentRatio).to.equal(ethers.parseEther("39.0625")); // 10000 * 10^18 >> 8 = 39.0625 * 10^18

            // 1 BNB potential payout (would normally give 39.0625 DXF, but we have 1000 DXF remaining, so no capping)
            const potentialPayout = ethers.parseEther("1");
            const calculatedReward = await deathFun.calculateRewardAmount(potentialPayout);
            const expectedReward = ethers.parseEther("39.0625"); // Should get full 39.0625 DXF (1 BNB * 39.0625 DXF/BNB)
            
            expect(calculatedReward).to.equal(expectedReward);

            // Now test actual capping: set to only 10 DXF remaining
            const almostFull = MAX_REWARD_MINT - ethers.parseEther("10");
            await deathFun.setTotalRewardsMinted(almostFull);

            // 1 BNB potential payout (would normally give 39.0625 DXF but should be capped to 10 DXF)
            const cappedReward = await deathFun.calculateRewardAmount(potentialPayout);
            expect(cappedReward).to.equal(ethers.parseEther("10")); // Capped to remaining 10 DXF
        });
    });

    describe("Halving Mechanism", function () {
        it("Should halve reward ratio after 100M DXF minted", async function () {
            // Set total rewards to exactly the halving threshold
            await deathFun.setTotalRewardsMinted(HALVING_THRESHOLD);
            
            const currentRatio = await deathFun.getCurrentRewardRatio();
            expect(currentRatio).to.equal(INITIAL_REWARD_RATIO / BigInt(2));
        });

        it("Should quarter reward ratio after 200M DXF minted", async function () {
            // Set total rewards to exactly 2x the halving threshold
            await deathFun.setTotalRewardsMinted(HALVING_THRESHOLD * BigInt(2));
            
            const currentRatio = await deathFun.getCurrentRewardRatio();
            expect(currentRatio).to.equal(INITIAL_REWARD_RATIO / BigInt(4));
        });

        it("Should return 0 ratio after many halvings", async function () {
            // Set total rewards to a very high amount (64+ halvings)
            const veryHighAmount = HALVING_THRESHOLD * BigInt(64);
            await deathFun.setTotalRewardsMinted(veryHighAmount);
            
            const currentRatio = await deathFun.getCurrentRewardRatio();
            expect(currentRatio).to.equal(0);
        });
    });

    describe("Admin Functions", function () {
        it("Should allow owner to update totalRewardsMinted", async function () {
            const newTotal = ethers.parseEther("1000000"); // 1M DXF
            
            await deathFun.setTotalRewardsMinted(newTotal);
            expect(await deathFun.totalRewardsMinted()).to.equal(newTotal);
        });

        it("Should not allow decreasing totalRewardsMinted", async function () {
            const initial = ethers.parseEther("1000000"); // 1M DXF
            await deathFun.setTotalRewardsMinted(initial);
            
            const lower = ethers.parseEther("500000"); // 500k DXF
            await expect(deathFun.setTotalRewardsMinted(lower))
                .to.be.revertedWith("Cannot decrease totalRewardsMinted");
        });
    });
});