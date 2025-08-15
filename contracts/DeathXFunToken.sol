// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/**
 * @title DeathXFunToken
 * @dev ERC20 token for the DeathX Fun gaming ecosystem
 * 
 * Features:
 * - Ownable: Owner can manage minters and whitelist
 * - Pausable: Contract can be paused, but whitelisted addresses can still transfer
 * - Minter Role: Designated addresses can mint tokens
 * - Whitelist: Addresses that can transfer when contract is paused
 * - Burn: Token holders can burn their tokens
 */
contract DeathXFunToken is ERC20, Ownable, Pausable {
    // Role mappings
    mapping(address => bool) public minters;
    mapping(address => bool) public whitelist;
    
    // Max supply cap
    uint256 public constant MAX_SUPPLY = 1000000000 * 10**18; // 1 billion tokens
    
    // Events
    event MinterAdded(address indexed minter);
    event MinterRemoved(address indexed minter);
    event WhitelistAdded(address indexed account);
    event WhitelistRemoved(address indexed account);

    // Modifiers
    modifier onlyMinter() {
        require(minters[msg.sender], "DeathXFunToken: caller is not a minter");
        _;
    }

    modifier whenNotPausedOrWhitelisted(address account) {
        require(!paused() || whitelist[account], "DeathXFunToken: token transfer while paused and not whitelisted");
        _;
    }

    /**
     * @dev Constructor
     * Deployer becomes the initial owner, no initial supply
     */
    constructor() ERC20("DeathXFun", "DXF") {
        // Add deployer to whitelist and minters
        whitelist[msg.sender] = true;
        minters[msg.sender] = true;
        
        emit MinterAdded(msg.sender);
        emit WhitelistAdded(msg.sender);
    }

    /**
     * @dev Override transfer to implement pause mechanisms
     */
    function transfer(address to, uint256 amount) 
        public 
        override 
        whenNotPausedOrWhitelisted(msg.sender) 
        returns (bool) 
    {
        return super.transfer(to, amount);
    }

    /**
     * @dev Override transferFrom to implement pause mechanisms
     */
    function transferFrom(address from, address to, uint256 amount) 
        public 
        override 
        whenNotPausedOrWhitelisted(from) 
        returns (bool) 
    {
        return super.transferFrom(from, to, amount);
    }

    /**
     * @dev Mint tokens to a specific address
     * @param to Address to mint tokens to
     * @param amount Amount of tokens to mint (in wei)
     */
    function mint(address to, uint256 amount) public onlyMinter {
        require(to != address(0), "DeathXFunToken: mint to zero address");
        require(amount > 0, "DeathXFunToken: mint amount must be greater than 0");
        require(totalSupply() + amount <= MAX_SUPPLY, "DeathXFunToken: would exceed max supply");
        
        _mint(to, amount);
    }

    /**
     * @dev Burn tokens from caller's balance
     * @param amount Amount of tokens to burn (in wei)
     */
    function burn(uint256 amount) public {
        require(amount > 0, "DeathXFunToken: burn amount must be greater than 0");
        require(balanceOf(msg.sender) >= amount, "DeathXFunToken: burn amount exceeds balance");
        
        _burn(msg.sender, amount);
    }

    /**
     * @dev Add address to minter role
     * @param minter Address to add as minter
     */
    function addMinter(address minter) public onlyOwner {
        require(minter != address(0), "DeathXFunToken: minter cannot be zero address");
        require(!minters[minter], "DeathXFunToken: address is already a minter");
        
        minters[minter] = true;
        emit MinterAdded(minter);
    }

    /**
     * @dev Remove address from minter role
     * @param minter Address to remove from minters
     */
    function removeMinter(address minter) public onlyOwner {
        require(minters[minter], "DeathXFunToken: address is not a minter");
        
        minters[minter] = false;
        emit MinterRemoved(minter);
    }

    /**
     * @dev Add address to whitelist (can transfer when paused)
     * @param account Address to add to whitelist
     */
    function addToWhitelist(address account) public onlyOwner {
        require(account != address(0), "DeathXFunToken: account cannot be zero address");
        require(!whitelist[account], "DeathXFunToken: address is already whitelisted");
        
        whitelist[account] = true;
        emit WhitelistAdded(account);
    }

    /**
     * @dev Remove address from whitelist
     * @param account Address to remove from whitelist
     */
    function removeFromWhitelist(address account) public onlyOwner {
        require(whitelist[account], "DeathXFunToken: address is not whitelisted");
        
        whitelist[account] = false;
        emit WhitelistRemoved(account);
    }

    /**
     * @dev Add multiple addresses to whitelist in batch
     * @param accounts Array of addresses to add to whitelist
     */
    function addToWhitelistBatch(address[] calldata accounts) public onlyOwner {
        for (uint256 i = 0; i < accounts.length; i++) {
            address account = accounts[i];
            if (account != address(0) && !whitelist[account]) {
                whitelist[account] = true;
                emit WhitelistAdded(account);
            }
        }
    }


    /**
     * @dev Pause the contract
     */
    function pause() public onlyOwner {
        _pause();
    }

    /**
     * @dev Unpause the contract
     */
    function unpause() public onlyOwner {
        _unpause();
    }

    /**
     * @dev Check if an address is a minter
     * @param account Address to check
     * @return bool True if address is a minter
     */
    function isMinter(address account) public view returns (bool) {
        return minters[account];
    }

    /**
     * @dev Check if an address is whitelisted
     * @param account Address to check
     * @return bool True if address is whitelisted
     */
    function isWhitelisted(address account) public view returns (bool) {
        return whitelist[account];
    }


}