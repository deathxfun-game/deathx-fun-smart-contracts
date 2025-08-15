// SPDX-License-Identifier: MIT
pragma solidity ^0.8.13;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

interface IUniversalRouter {
    function execute(
        bytes calldata commands,
        bytes[] calldata inputs
    ) external payable;
}

contract DXFAutoBuyBack is Ownable {
    address public immutable router;
    
    bytes public swapPath;
    address public recipient;

    uint256 public batchAmount = 10 ** 17;  // 0.1 BNB

    event UpdateRecipient(address newRecipient);
    event UpdateBatchAmount(uint256 newBatchAmount);
    event UpdateSwapPath(bytes newSwapPath);
    event BuyBack(uint256 amount, address recipient);

    constructor(address _recipient, address _router) Ownable() {
        recipient = _recipient;
        router = _router;
    }

    receive() external payable {
        if (address(this).balance >= batchAmount && swapPath.length > 0) {
            _processBuyBack(batchAmount);
        }
    }

    function _processBuyBack(uint256 amount) internal {
        bytes memory swapInput = abi.encode(
            recipient,
            amount,
            0,
            swapPath,
            false
        );
        // BNB payment
        // commands: 0x0b00 - WRAP_ETH, V3_SWAP_EXACT_IN
        bytes[] memory inputs = new bytes[](2);
        inputs[0] = abi.encode(address(2), amount);
        inputs[1] = swapInput;
        IUniversalRouter(router).execute{value: amount}(hex"0b00", inputs);
        emit BuyBack(amount, recipient);
    }


    /******************** Management Functions ********************/
    function processBuyBack(uint256 amount) external onlyOwner {
        _processBuyBack(amount);
    }

    function setRecipient(address _recipient) external onlyOwner {
        recipient = _recipient;
        emit UpdateRecipient(_recipient);
    }

    function setBatchAmount(uint256 _batchAmount) external onlyOwner {
        batchAmount = _batchAmount;
        emit UpdateBatchAmount(_batchAmount);
    }

    function setSwapPath(bytes calldata _swapPath) external onlyOwner {
        swapPath = _swapPath;
        emit UpdateSwapPath(_swapPath);
    }
    
}
