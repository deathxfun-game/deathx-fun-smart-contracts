const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("DeathXFunToken", function () {
    let token;
    let owner;
    let minter;
    let user1;
    let user2;
    let user3;

    const MAX_SUPPLY = 1000000000; // 1 billion tokens
    const MAX_SUPPLY_WEI = ethers.parseEther(MAX_SUPPLY.toString());

    beforeEach(async function () {
        // Get signers
        [owner, minter, user1, user2, user3] = await ethers.getSigners();

        // Deploy token contract (owner will be the deployer)
        const DeathXFunToken = await ethers.getContractFactory("DeathXFunToken");
        token = await DeathXFunToken.connect(owner).deploy();
        await token.waitForDeployment();
    });

    describe("Deployment", function () {
        it("Should set the correct name and symbol", async function () {
            expect(await token.name()).to.equal("DeathXFun");
            expect(await token.symbol()).to.equal("DXF");
        });

        it("Should start with zero initial supply", async function () {
            expect(await token.totalSupply()).to.equal(0);
            expect(await token.balanceOf(owner.address)).to.equal(0);
        });

        it("Should set the correct max supply", async function () {
            expect(await token.MAX_SUPPLY()).to.equal(MAX_SUPPLY_WEI);
        });

        it("Should set the correct owner", async function () {
            expect(await token.owner()).to.equal(owner.address);
        });

        it("Should start unpaused", async function () {
            expect(await token.paused()).to.equal(false);
        });

        it("Should set owner as initial minter and whitelisted", async function () {
            expect(await token.isMinter(owner.address)).to.equal(true);
            expect(await token.isWhitelisted(owner.address)).to.equal(true);
        });

    });

    describe("Minter Management", function () {
        it("Should allow owner to add minter", async function () {
            await expect(token.addMinter(minter.address))
                .to.emit(token, "MinterAdded")
                .withArgs(minter.address);
            
            expect(await token.isMinter(minter.address)).to.equal(true);
        });

        it("Should allow owner to remove minter", async function () {
            await token.addMinter(minter.address);
            
            await expect(token.removeMinter(minter.address))
                .to.emit(token, "MinterRemoved")
                .withArgs(minter.address);
            
            expect(await token.isMinter(minter.address)).to.equal(false);
        });

        it("Should not allow non-owner to add minter", async function () {
            await expect(token.connect(user1).addMinter(minter.address))
                .to.be.revertedWith("Ownable: caller is not the owner");
        });

        it("Should not allow adding zero address as minter", async function () {
            await expect(token.addMinter(ethers.ZeroAddress))
                .to.be.revertedWith("DeathXFunToken: minter cannot be zero address");
        });

        it("Should not allow adding existing minter", async function () {
            await token.addMinter(minter.address);
            await expect(token.addMinter(minter.address))
                .to.be.revertedWith("DeathXFunToken: address is already a minter");
        });
    });

    describe("Whitelist Management", function () {
        it("Should allow owner to add to whitelist", async function () {
            await expect(token.addToWhitelist(user1.address))
                .to.emit(token, "WhitelistAdded")
                .withArgs(user1.address);
            
            expect(await token.isWhitelisted(user1.address)).to.equal(true);
        });

        it("Should allow owner to remove from whitelist", async function () {
            await token.addToWhitelist(user1.address);
            
            await expect(token.removeFromWhitelist(user1.address))
                .to.emit(token, "WhitelistRemoved")
                .withArgs(user1.address);
            
            expect(await token.isWhitelisted(user1.address)).to.equal(false);
        });

        it("Should allow batch whitelist addition", async function () {
            const accounts = [user1.address, user2.address, user3.address];
            
            await token.addToWhitelistBatch(accounts);
            
            for (const account of accounts) {
                expect(await token.isWhitelisted(account)).to.equal(true);
            }
        });

        it("Should not allow non-owner to manage whitelist", async function () {
            await expect(token.connect(user1).addToWhitelist(user2.address))
                .to.be.revertedWith("Ownable: caller is not the owner");
        });
    });

    describe("Minting", function () {
        beforeEach(async function () {
            await token.addMinter(minter.address);
        });

        it("Should allow minter to mint tokens", async function () {
            const mintAmount = ethers.parseEther("1000");
            
            await token.connect(minter).mint(user1.address, mintAmount);
            
            expect(await token.balanceOf(user1.address)).to.equal(mintAmount);
            expect(await token.totalSupply()).to.equal(mintAmount);
        });

        it("Should not allow non-minter to mint", async function () {
            const mintAmount = ethers.parseEther("1000");
            
            await expect(token.connect(user1).mint(user2.address, mintAmount))
                .to.be.revertedWith("DeathXFunToken: caller is not a minter");
        });

        it("Should not allow minting to zero address", async function () {
            const mintAmount = ethers.parseEther("1000");
            
            await expect(token.connect(minter).mint(ethers.ZeroAddress, mintAmount))
                .to.be.revertedWith("DeathXFunToken: mint to zero address");
        });

        it("Should not allow minting zero amount", async function () {
            await expect(token.connect(minter).mint(user1.address, 0))
                .to.be.revertedWith("DeathXFunToken: mint amount must be greater than 0");
        });

        it("Should not allow minting more than max supply", async function () {
            const excessAmount = MAX_SUPPLY_WEI + ethers.parseEther("1");
            
            await expect(token.connect(minter).mint(user1.address, excessAmount))
                .to.be.revertedWith("DeathXFunToken: would exceed max supply");
        });

        it("Should allow minting up to max supply", async function () {
            await token.connect(minter).mint(user1.address, MAX_SUPPLY_WEI);
            
            expect(await token.totalSupply()).to.equal(MAX_SUPPLY_WEI);
            expect(await token.balanceOf(user1.address)).to.equal(MAX_SUPPLY_WEI);
        });
    });

    describe("Burning", function () {
        beforeEach(async function () {
            // Mint some tokens to owner for burning tests
            await token.addMinter(minter.address);
            await token.connect(minter).mint(owner.address, ethers.parseEther("10000"));
        });

        it("Should allow token holders to burn their tokens", async function () {
            const burnAmount = ethers.parseEther("1000");
            const initialBalance = await token.balanceOf(owner.address);
            const initialSupply = await token.totalSupply();
            
            await token.connect(owner).burn(burnAmount);
            
            expect(await token.balanceOf(owner.address)).to.equal(initialBalance - burnAmount);
            expect(await token.totalSupply()).to.equal(initialSupply - burnAmount);
        });

        it("Should not allow burning more than balance", async function () {
            const balance = await token.balanceOf(owner.address);
            const burnAmount = balance + ethers.parseEther("1");
            
            await expect(token.connect(owner).burn(burnAmount))
                .to.be.revertedWith("DeathXFunToken: burn amount exceeds balance");
        });

        it("Should not allow burning zero amount", async function () {
            await expect(token.connect(owner).burn(0))
                .to.be.revertedWith("DeathXFunToken: burn amount must be greater than 0");
        });
    });

    describe("Pause Functionality", function () {
        it("Should allow owner to pause and unpause", async function () {
            await token.pause();
            expect(await token.paused()).to.equal(true);
            
            await token.unpause();
            expect(await token.paused()).to.equal(false);
        });

        it("Should not allow transfers when paused (non-whitelisted)", async function () {
            // First mint some tokens and give to user1
            await token.addMinter(minter.address);
            const transferAmount = ethers.parseEther("100");
            await token.connect(minter).mint(user1.address, transferAmount);
            
            await token.pause();
            
            await expect(token.connect(user1).transfer(user2.address, transferAmount))
                .to.be.revertedWith("DeathXFunToken: token transfer while paused and not whitelisted");
        });

        it("Should allow transfers when paused (whitelisted addresses)", async function () {
            // First mint some tokens and give to user1
            await token.addMinter(minter.address);
            const transferAmount = ethers.parseEther("100");
            await token.connect(minter).mint(user1.address, transferAmount);
            await token.addToWhitelist(user1.address);
            
            await token.pause();
            
            await expect(token.connect(user1).transfer(user2.address, transferAmount))
                .to.not.be.reverted;
            
            expect(await token.balanceOf(user2.address)).to.equal(transferAmount);
        });

        it("Should not allow non-owner to pause", async function () {
            await expect(token.connect(user1).pause())
                .to.be.revertedWith("Ownable: caller is not the owner");
        });
    });


    describe("Standard ERC20 Functionality", function () {
        beforeEach(async function () {
            // Mint some tokens to owner for testing
            await token.addMinter(minter.address);
            await token.connect(minter).mint(owner.address, ethers.parseEther("10000"));
        });

        it("Should handle transfers correctly", async function () {
            const transferAmount = ethers.parseEther("1000");
            const initialOwnerBalance = await token.balanceOf(owner.address);
            
            await expect(token.transfer(user1.address, transferAmount))
                .to.emit(token, "Transfer")
                .withArgs(owner.address, user1.address, transferAmount);
            
            expect(await token.balanceOf(user1.address)).to.equal(transferAmount);
            expect(await token.balanceOf(owner.address)).to.equal(initialOwnerBalance - transferAmount);
        });

        it("Should handle allowances correctly", async function () {
            const allowanceAmount = ethers.parseEther("1000");
            
            await token.approve(user1.address, allowanceAmount);
            expect(await token.allowance(owner.address, user1.address)).to.equal(allowanceAmount);
            
            const transferAmount = ethers.parseEther("500");
            await token.connect(user1).transferFrom(owner.address, user2.address, transferAmount);
            
            expect(await token.balanceOf(user2.address)).to.equal(transferAmount);
            expect(await token.allowance(owner.address, user1.address)).to.equal(allowanceAmount - transferAmount);
        });
    });

    describe("Edge Cases", function () {
        it("Should start with zero supply and max supply of 1 billion tokens", async function () {
            expect(await token.totalSupply()).to.equal(0);
            expect(await token.MAX_SUPPLY()).to.equal(ethers.parseEther("1000000000"));
            expect(await token.balanceOf(owner.address)).to.equal(0);
        });

        it("Should set deployer as owner", async function () {
            expect(await token.owner()).to.equal(owner.address);
        });
    });
});