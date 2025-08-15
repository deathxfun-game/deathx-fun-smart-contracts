const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");
const { time, loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

describe("DeathFun Contract", function () {
  // Fixture to deploy the contract
  async function deployDeathFunFixture() {
    const [owner, admin, player, otherPlayer] = await ethers.getSigners();

    const messagePrefix = "DeathFunBSC";

    // Deploy the upgradeable contract
    const DeathFun = await ethers.getContractFactory("DeathFun");
    const deathFun = await upgrades.deployProxy(DeathFun, [messagePrefix], {
      initializer: "initialize",
      kind: "uups",
    });

    await deathFun.waitForDeployment();

    return { deathFun, owner, admin, player, otherPlayer, messagePrefix };
  }

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      const { deathFun, owner } = await loadFixture(deployDeathFunFixture);
      expect(await deathFun.owner()).to.equal(owner.address);
    });

    it("Should set the message prefix", async function () {
      const { deathFun, messagePrefix } = await loadFixture(deployDeathFunFixture);
      expect(await deathFun.messagePrefix()).to.equal(messagePrefix);
    });

    it("Should initialize game counter to 0", async function () {
      const { deathFun } = await loadFixture(deployDeathFunFixture);
      expect(await deathFun.gameCounter()).to.equal(0);
    });

    it("Should set owner as admin", async function () {
      const { deathFun, owner } = await loadFixture(deployDeathFunFixture);
      expect(await deathFun.isAdmin(owner.address)).to.be.true;
    });
  });

  describe("Admin Management", function () {
    it("Should allow owner to add admin", async function () {
      const { deathFun, owner, admin } = await loadFixture(deployDeathFunFixture);

      await expect(deathFun.connect(owner).addAdmin(admin.address))
        .to.emit(deathFun, "AdminAdded")
        .withArgs(admin.address);

      expect(await deathFun.isAdmin(admin.address)).to.be.true;
    });

    it("Should allow owner to remove admin", async function () {
      const { deathFun, owner, admin } = await loadFixture(deployDeathFunFixture);

      // First add admin
      await deathFun.connect(owner).addAdmin(admin.address);

      // Then remove admin
      await expect(deathFun.connect(owner).removeAdmin(admin.address))
        .to.emit(deathFun, "AdminRemoved")
        .withArgs(admin.address);

      expect(await deathFun.isAdmin(admin.address)).to.be.false;
    });

    it("Should not allow non-owner to add admin", async function () {
      const { deathFun, admin, player } = await loadFixture(deployDeathFunFixture);

      await expect(deathFun.connect(player).addAdmin(admin.address)).to.be.revertedWithCustomError(
        deathFun,
        "OwnableUnauthorizedAccount"
      );
    });

    it("Should not allow removing owner as admin", async function () {
      const { deathFun, owner } = await loadFixture(deployDeathFunFixture);

      await expect(deathFun.connect(owner).removeAdmin(owner.address)).to.be.revertedWith("Cannot remove owner");
    });
  });

  describe("Game Creation", function () {
    async function createValidSignature(
      deathFun,
      signer,
      preliminaryGameId,
      gameSeedHash,
      algoVersion,
      gameConfig,
      playerAddress,
      betAmount,
      deadline
    ) {
      const messagePrefix = await deathFun.messagePrefix();

      const messageHash = ethers.keccak256(
        ethers.AbiCoder.defaultAbiCoder().encode(
          ["string", "string", "bytes32", "string", "string", "address", "uint256", "uint256"],
          [
            `${messagePrefix}:createGame`,
            preliminaryGameId,
            gameSeedHash,
            algoVersion,
            gameConfig,
            playerAddress,
            betAmount,
            deadline,
          ]
        )
      );

      const signature = await signer.signMessage(ethers.getBytes(messageHash));
      return signature;
    }

    it("Should generate right signature", async function () {
      const { deathFun, owner, player } = await loadFixture(deployDeathFunFixture);
    
      const preliminaryGameId = "278f0ffd-e0ae-4672-a5dc-7ddffc49b4b2";
      const gameSeedHash = "0x2d29b559df184a2cd785395550a8bb8193db1dbd3097fdc539fc55db66a1bfb3";
      const algoVersion = "v1";
      const gameConfig = JSON.stringify({ rowConfig: [3, 4, 5, 4, 3, 4, 5, 6] });
      const betAmount = ethers.parseEther("0.01");
      const deadline = 1753890296;
      const playerAddress = "0x69c6549f5BF0Aaa1fb99DFcf8e21E5B9c90C3436";
      console.log(
        "sig",
        await createValidSignature(
          deathFun,
          owner,
          preliminaryGameId,
          gameSeedHash,
          algoVersion,
          gameConfig,
          playerAddress,
          betAmount,
          deadline
        )
      );
    });

    it("Should create a game with valid signature", async function () {
      const { deathFun, owner, player } = await loadFixture(deployDeathFunFixture);

      const preliminaryGameId = "test-game-123";
      const gameSeedHash = ethers.keccak256(ethers.toUtf8Bytes("test-seed"));
      const algoVersion = "v1";
      const gameConfig = JSON.stringify([{ tiles: 3 }, { tiles: 4 }, { tiles: 5 }]);
      const betAmount = ethers.parseEther("0.1");
      const deadline = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now

      const signature = await createValidSignature(
        deathFun,
        owner,
        preliminaryGameId,
        gameSeedHash,
        algoVersion,
        gameConfig,
        player.address,
        betAmount,
        deadline
      );

      await expect(
        deathFun
          .connect(player)
          .createGame(preliminaryGameId, gameSeedHash, algoVersion, gameConfig, deadline, signature, {
            value: betAmount,
          })
      )
        .to.emit(deathFun, "GameCreated")
        .withArgs(preliminaryGameId, 1, player.address, betAmount, gameSeedHash);

      expect(await deathFun.gameCounter()).to.equal(1);
      expect(await deathFun.getOnChainGameId(preliminaryGameId)).to.equal(1);
    });

    it("Should reject expired signature", async function () {
      const { deathFun, owner, player } = await loadFixture(deployDeathFunFixture);

      const preliminaryGameId = "test-game-123";
      const gameSeedHash = ethers.keccak256(ethers.toUtf8Bytes("test-seed"));
      const algoVersion = "v1";
      const gameConfig = JSON.stringify([{ tiles: 3 }, { tiles: 4 }, { tiles: 5 }]);
      const betAmount = ethers.parseEther("0.1");
      const deadline = Math.floor(Date.now() / 1000) - 3600; // 1 hour ago (expired)

      const signature = await createValidSignature(
        deathFun,
        owner,
        preliminaryGameId,
        gameSeedHash,
        algoVersion,
        gameConfig,
        player.address,
        betAmount,
        deadline
      );

      await expect(
        deathFun
          .connect(player)
          .createGame(preliminaryGameId, gameSeedHash, algoVersion, gameConfig, deadline, signature, {
            value: betAmount,
          })
      ).to.be.revertedWith("Signature expired");
    });

    it("Should reject invalid signature", async function () {
      const { deathFun, player } = await loadFixture(deployDeathFunFixture);

      const preliminaryGameId = "0c70c124-90d7-46de-b8a7-f469a386ce7a";
      const gameSeedHash = "0xc9c3c6f84fe8b5eb8536f3320b292ca6c687b34638d32509a3e72aac30955a5c";
      const algoVersion = "v1";
      const gameConfig = JSON.stringify({ rowConfig: [3, 4, 5, 4, 3, 4, 5, 6] });
      const betAmount = ethers.parseEther("0.01");
      const deadline = 1753888639;

      const invalidSignature =
        "0xb1483991cb513e4daceca2076597865d9bb8c2a020ff3b6c215ca827ad25d83251d52451eca0ef0ebb19ffd251b2847caa7d2bd5ae5fa368707e0aa8ea2420481b";

      await expect(
        deathFun
          .connect(player)
          .createGame(preliminaryGameId, gameSeedHash, algoVersion, gameConfig, deadline, invalidSignature, {
            value: betAmount,
          })
      ).to.be.revertedWithCustomError(deathFun, "InvalidServerSignature");
    });

    it("Should not allow duplicate game IDs", async function () {
      const { deathFun, owner, player } = await loadFixture(deployDeathFunFixture);

      const preliminaryGameId = "test-game-123";
      const gameSeedHash = ethers.keccak256(ethers.toUtf8Bytes("test-seed"));
      const algoVersion = "v1";
      const gameConfig = JSON.stringify([{ tiles: 3 }, { tiles: 4 }, { tiles: 5 }]);
      const betAmount = ethers.parseEther("0.1");
      const deadline = Math.floor(Date.now() / 1000) + 3600;

      const signature = await createValidSignature(
        deathFun,
        owner,
        preliminaryGameId,
        gameSeedHash,
        algoVersion,
        gameConfig,
        player.address,
        betAmount,
        deadline
      );

      // Create first game
      await deathFun
        .connect(player)
        .createGame(preliminaryGameId, gameSeedHash, algoVersion, gameConfig, deadline, signature, {
          value: betAmount,
        });

      // Try to create duplicate
      await expect(
        deathFun
          .connect(player)
          .createGame(preliminaryGameId, gameSeedHash, algoVersion, gameConfig, deadline, signature, {
            value: betAmount,
          })
      ).to.be.revertedWithCustomError(deathFun, "GameAlreadyExists");
    });
  });

  describe("Cash Out", function () {
    async function createValidSignature(deathFun, signer, onchainGameId, payoutAmount, gameState, gameSeed, deadline) {
      const messagePrefix = await deathFun.messagePrefix();

      const messageHash = ethers.keccak256(
        ethers.AbiCoder.defaultAbiCoder().encode(
          ["string", "uint256", "uint256", "string", "string", "uint256"],
          [`${messagePrefix}:cashOut`, onchainGameId, payoutAmount, gameState, gameSeed, deadline]
        )
      );

      // const signature = await signer.signMessage(ethers.getBytes(messageHash));
      const signature = await signer.signMessage(ethers.getBytes(messageHash));
      return signature;
    }

    async function createGameFixture() {
      const fixture = await loadFixture(deployDeathFunFixture);
      const { deathFun, owner, player } = fixture;

      const preliminaryGameId = "test-game-123";
      const gameSeedHash = ethers.keccak256(ethers.toUtf8Bytes("test-seed"));
      const algoVersion = "v1";
      const gameConfig = JSON.stringify([{ tiles: 3 }, { tiles: 4 }, { tiles: 5 }]);
      const betAmount = ethers.parseEther("0.1");
      const deadline = Math.floor(Date.now() / 1000) + 3600;

      const messagePrefix = await deathFun.messagePrefix();
      const messageHash = ethers.keccak256(
        ethers.AbiCoder.defaultAbiCoder().encode(
          ["string", "string", "bytes32", "string", "string", "address", "uint256", "uint256"],
          [
            `${messagePrefix}:createGame`,
            preliminaryGameId,
            gameSeedHash,
            algoVersion,
            gameConfig,
            player.address,
            betAmount,
            deadline,
          ]
        )
      );

      const signature = await owner.signMessage(ethers.getBytes(messageHash));

      await deathFun
        .connect(player)
        .createGame(preliminaryGameId, gameSeedHash, algoVersion, gameConfig, deadline, signature, {
          value: betAmount,
        });

      return { ...fixture, preliminaryGameId, betAmount };
    }

    it("Should allow admin to cash out game", async function () {
      const { deathFun, owner, player, preliminaryGameId, betAmount } = await loadFixture(createGameFixture);

      const onChainGameId = 1;
      const payoutAmount = ethers.parseEther("0.15"); // 1.5x payout
      const gameState = JSON.stringify({ moves: [{ row: 0, tile: 1, result: "safe" }] });
      const gameSeed = "test-seed-revealed";

      const initialBalance = await ethers.provider.getBalance(player.address);

      await expect(
        deathFun.connect(owner).cashOut(
          onChainGameId,
          payoutAmount,
          gameState,
          gameSeed,
          0, // deadline not needed for admin
          "0x" // signature not needed for admin
        )
      )
        .to.emit(deathFun, "GameStatusUpdated")
        .withArgs(onChainGameId, 1) // GameStatus.Won
        .and.to.emit(deathFun, "PayoutSent")
        .withArgs(onChainGameId, payoutAmount, player.address);

      const finalBalance = await ethers.provider.getBalance(player.address);
      expect(finalBalance - initialBalance).to.equal(payoutAmount);

      const game = await deathFun.getGameDetails(onChainGameId);
      expect(game.status).to.equal(1); // GameStatus.Won
      expect(game.payoutAmount).to.equal(payoutAmount);
      expect(game.gameSeed).to.equal(gameSeed);
    });

    it("Should not allow cash out of non-existent game", async function () {
      const { deathFun, owner } = await loadFixture(deployDeathFunFixture);

      await expect(
        deathFun.connect(owner).cashOut(
          999, // non-existent game
          ethers.parseEther("0.1"),
          "{}",
          "seed",
          0,
          "0x"
        )
      ).to.be.revertedWithCustomError(deathFun, "GameDoesNotExist");
    });

    it("Should not allow cash out with zero payout", async function () {
      const { deathFun, owner } = await loadFixture(createGameFixture);

      await expect(
        deathFun.connect(owner).cashOut(
          1,
          0, // zero payout
          "{}",
          "seed",
          0,
          "0x"
        )
      ).to.be.revertedWith("PayoutZero");
    });
  });

  describe("Mark Game as Lost", function () {
    async function createGameFixture() {
      const fixture = await loadFixture(deployDeathFunFixture);
      const { deathFun, owner, player } = fixture;

      const preliminaryGameId = "test-game-123";
      const gameSeedHash = ethers.keccak256(ethers.toUtf8Bytes("test-seed"));
      const algoVersion = "v1";
      const gameConfig = JSON.stringify([{ tiles: 3 }, { tiles: 4 }, { tiles: 5 }]);
      const betAmount = ethers.parseEther("0.1");
      const deadline = Math.floor(Date.now() / 1000) + 3600;

      const messagePrefix = await deathFun.messagePrefix();
      const messageHash = ethers.keccak256(
        ethers.AbiCoder.defaultAbiCoder().encode(
          ["string", "string", "bytes32", "string", "string", "address", "uint256", "uint256"],
          [
            `${messagePrefix}:createGame`,
            preliminaryGameId,
            gameSeedHash,
            algoVersion,
            gameConfig,
            player.address,
            betAmount,
            deadline,
          ]
        )
      );

      const signature = await owner.signMessage(ethers.getBytes(messageHash));

      await deathFun
        .connect(player)
        .createGame(preliminaryGameId, gameSeedHash, algoVersion, gameConfig, deadline, signature, {
          value: betAmount,
        });

      return { ...fixture, preliminaryGameId, betAmount };
    }

    it("Should allow admin to mark game as lost", async function () {
      const { deathFun, owner } = await loadFixture(createGameFixture);

      const onChainGameId = 1;
      const gameState = JSON.stringify({ moves: [{ row: 0, tile: 2, result: "death" }] });
      const gameSeed = "test-seed-revealed";

      await expect(
        deathFun.connect(owner).markGameAsLost(
          onChainGameId,
          gameState,
          gameSeed,
          0, // deadline not needed for admin
          "0x" // signature not needed for admin
        )
      )
        .to.emit(deathFun, "GameStatusUpdated")
        .withArgs(onChainGameId, 2); // GameStatus.Lost

      const game = await deathFun.getGameDetails(onChainGameId);
      expect(game.status).to.equal(2); // GameStatus.Lost
      expect(game.gameSeed).to.equal(gameSeed);
      expect(game.gameState).to.equal(gameState);
    });
  });

  describe("Funds Management", function () {
    it("Should allow owner to withdraw funds", async function () {
      const { deathFun, owner, player } = await loadFixture(deployDeathFunFixture);

      // Send some ETH to contract
      await player.sendTransaction({
        to: await deathFun.getAddress(),
        value: ethers.parseEther("1.0"),
      });

      const withdrawAmount = ethers.parseEther("0.5");
      const initialBalance = await ethers.provider.getBalance(owner.address);

      const tx = await deathFun.connect(owner).withdrawFunds(withdrawAmount, owner.address);
      const receipt = await tx.wait();
      const gasUsed = receipt.gasUsed * receipt.gasPrice;

      const finalBalance = await ethers.provider.getBalance(owner.address);
      expect(finalBalance - initialBalance + gasUsed).to.equal(withdrawAmount);
    });

    it("Should not allow non-owner to withdraw funds", async function () {
      const { deathFun, player } = await loadFixture(deployDeathFunFixture);

      await expect(
        deathFun.connect(player).withdrawFunds(ethers.parseEther("0.1"), player.address)
      ).to.be.revertedWithCustomError(deathFun, "OwnableUnauthorizedAccount");
    });

    it("Should allow admin to pay referrals", async function () {
      const { deathFun, owner, player } = await loadFixture(deployDeathFunFixture);

      // Send some ETH to contract
      await player.sendTransaction({
        to: await deathFun.getAddress(),
        value: ethers.parseEther("1.0"),
      });

      const referralAmount = ethers.parseEther("0.1");
      const initialBalance = await ethers.provider.getBalance(player.address);

      await expect(deathFun.connect(owner).payReferral(referralAmount, player.address))
        .to.emit(deathFun, "ReferralPaid")
        .withArgs(player.address, referralAmount, owner.address);

      const finalBalance = await ethers.provider.getBalance(player.address);
      expect(finalBalance - initialBalance).to.equal(referralAmount);
    });
  });

  describe("Receive Function", function () {
    it("Should accept direct ETH deposits", async function () {
      const { deathFun, player } = await loadFixture(deployDeathFunFixture);

      const depositAmount = ethers.parseEther("0.5");

      await expect(
        player.sendTransaction({
          to: await deathFun.getAddress(),
          value: depositAmount,
        })
      )
        .to.emit(deathFun, "DepositReceived")
        .withArgs(player.address, depositAmount);

      const contractBalance = await ethers.provider.getBalance(await deathFun.getAddress());
      expect(contractBalance).to.equal(depositAmount);
    });
  });
});
