const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("DeathFun DXF Token Setter", function () {
    let deathFun;
    let dxfToken;
    let owner;
    let user1;

    const MESSAGE_PREFIX = "DeathX.Fun";

    beforeEach(async function () {
        [owner, user1] = await ethers.getSigners();

        // Deploy DXF Token
        const DeathXFunToken = await ethers.getContractFactory("DeathXFunToken");
        dxfToken = await DeathXFunToken.deploy();
        await dxfToken.waitForDeployment();

        // Deploy DeathFun contract
        const DeathFun = await ethers.getContractFactory("DeathFun");
        deathFun = await ethers.deployContract("DeathFun");
        await deathFun.waitForDeployment();

        // Initialize DeathFun without DXF token (simulating old version)
        await deathFun.initialize(MESSAGE_PREFIX, ethers.ZeroAddress);
    });

    describe("setDXFToken Function", function () {
        it("Should allow owner to set DXF token address", async function () {
            const dxfTokenAddress = await dxfToken.getAddress();
            
            await expect(deathFun.setDXFToken(dxfTokenAddress))
                .to.not.be.reverted;
            
            expect(await deathFun.dxfToken()).to.equal(dxfTokenAddress);
        });

        it("Should not allow non-owner to set DXF token address", async function () {
            const dxfTokenAddress = await dxfToken.getAddress();
            
            await expect(deathFun.connect(user1).setDXFToken(dxfTokenAddress))
                .to.be.revertedWith("Ownable: caller is not the owner");
        });

        it("Should not allow setting zero address as DXF token", async function () {
            await expect(deathFun.setDXFToken(ethers.ZeroAddress))
                .to.be.revertedWith("Invalid DXF token address");
        });

        it("Should allow updating DXF token address", async function () {
            const dxfTokenAddress = await dxfToken.getAddress();
            
            // Set initial address
            await deathFun.setDXFToken(dxfTokenAddress);
            expect(await deathFun.dxfToken()).to.equal(dxfTokenAddress);
            
            // Deploy second token for testing
            const DeathXFunToken2 = await ethers.getContractFactory("DeathXFunToken");
            const dxfToken2 = await DeathXFunToken2.deploy();
            await dxfToken2.waitForDeployment();
            const dxfToken2Address = await dxfToken2.getAddress();
            
            // Update to new address
            await deathFun.setDXFToken(dxfToken2Address);
            expect(await deathFun.dxfToken()).to.equal(dxfToken2Address);
        });
    });

    describe("Integration with Reward System", function () {
        beforeEach(async function () {
            // Set up DXF token
            const dxfTokenAddress = await dxfToken.getAddress();
            await deathFun.setDXFToken(dxfTokenAddress);
            
            // Add DeathFun as minter
            await dxfToken.addMinter(await deathFun.getAddress());
            
            // Owner is already an admin from initialization
        });

        it("Should calculate rewards correctly after setting DXF token", async function () {
            const potentialPayout = ethers.parseEther("1"); // 1 BNB
            const expectedReward = ethers.parseEther("10000"); // 1 * 10000 = 10000 DXF
            
            const calculatedReward = await deathFun.calculateRewardAmount(potentialPayout);
            expect(calculatedReward).to.equal(expectedReward);
        });

        it("Should mint rewards correctly after setting DXF token", async function () {
            const betAmount = ethers.parseEther("0.01");
            const potentialPayout = ethers.parseEther("0.02");
            const expectedReward = ethers.parseEther("200"); // 0.02 * 10000 = 200 DXF

            // Create and mark game as lost to test minting
            const preliminaryGameId = "test-game-1";
            const gameSeedHash = ethers.keccak256(ethers.toUtf8Bytes("test-seed"));
            const algoVersion = "v1.0";
            const gameConfig = '{"rows": 10}';
            const deadline = Math.floor(Date.now() / 1000) + 3600;

            const messageHash = ethers.keccak256(
                ethers.AbiCoder.defaultAbiCoder().encode(
                    ["string", "string", "bytes32", "string", "string", "address", "uint256", "uint256"],
                    [`${MESSAGE_PREFIX}:createGame`, preliminaryGameId, gameSeedHash, algoVersion, gameConfig, owner.address, betAmount, deadline]
                )
            );
            const signature = await owner.signMessage(ethers.getBytes(messageHash));

            // Create game
            await deathFun.createGame(
                preliminaryGameId,
                gameSeedHash,
                algoVersion,
                gameConfig,
                deadline,
                signature,
                { value: betAmount }
            );

            const onChainGameId = await deathFun.getOnChainGameId(preliminaryGameId);

            // Mark game as lost
            await expect(deathFun.markGameAsLost(
                onChainGameId,
                '{"moves": [], "hitDeathTile": true}',
                "revealed-seed",
                potentialPayout,
                0,
                "0x"
            ))
            .to.emit(deathFun, "DXFRewardMinted")
            .withArgs(onChainGameId, owner.address, potentialPayout, expectedReward, await deathFun.INITIAL_REWARD_RATIO());

            // Check DXF balance
            expect(await dxfToken.balanceOf(owner.address)).to.equal(expectedReward);
        });
    });
});