// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./AuthorizationManager.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title SecureVault
 * @dev Holds funds and executes withdrawals only when authorized by AuthorizationManager.
 */
contract SecureVault is ReentrancyGuard {
    AuthorizationManager public immutable authorizationManager;

    event Deposit(address indexed sender, uint256 amount);
    event Withdrawal(address indexed recipient, uint256 amount, bytes32 indexed nonce);

    constructor(address _authorizationManager) {
        require(_authorizationManager != address(0), "Invalid auth manager address");
        authorizationManager = AuthorizationManager(_authorizationManager);
    }

    /**
     * @dev Fallback function to accept deposits.
     */
    receive() external payable {
        emit Deposit(msg.sender, msg.value);
    }

    /**
     * @dev Executes a withdrawal if the provided authorization is valid.
     * @param recipient The address receiving the funds.
     * @param amount The amount to be withdrawn.
     * @param nonce A unique identifier for the authorization.
     * @param signature The authorization signature.
     */
    function withdraw(
        address payable recipient,
        uint256 amount,
        bytes32 nonce,
        bytes calldata signature
    ) external nonReentrant {
        require(address(this).balance >= amount, "Insufficient vault balance");

        // Validate via AuthorizationManager
        // This will revert if the authorization is invalid or already consumed
        bool authorized = authorizationManager.verifyAuthorization(
            address(this),
            recipient,
            amount,
            nonce,
            signature
        );
        require(authorized, "Not authorized");

        // Transfer funds using CEI pattern
        (bool success, ) = recipient.call{value: amount}("");
        require(success, "Transfer failed");

        emit Withdrawal(recipient, amount, nonce);
    }
}
