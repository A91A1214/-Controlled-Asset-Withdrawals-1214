// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title AuthorizationManager
 * @dev Responsible for validating withdrawal permissions based on off-chain signatures.
 */
contract AuthorizationManager is Ownable {
    using ECDSA for bytes32;

    // Track consumed authorizations to prevent replays
    mapping(bytes32 => bool) public consumedAuthorizations;

    event AuthorizationConsumed(bytes32 indexed authId, address indexed vault, address indexed recipient, uint256 amount);

    constructor() Ownable(msg.sender) {}

    /**
     * @dev Verifies the authorization and marks it as consumed.
     * @param vault The address of the vault the withdrawal is for.
     * @param recipient The address receiving the funds.
     * @param amount The amount to be withdrawn.
     * @param nonce A unique identifier for this authorization.
     * @param signature The cryptographic signature from the authorized signer.
     */
    function verifyAuthorization(
        address vault,
        address recipient,
        uint256 amount,
        bytes32 nonce,
        bytes calldata signature
    ) external returns (bool) {
        // Construct the hash based on the parameters and context (chainId and current contract)
        bytes32 structHash = keccak256(
            abi.encode(
                vault,
                block.chainid,
                recipient,
                amount,
                nonce
            )
        );
        
        bytes32 hash = MessageHashUtils.toEthSignedMessageHash(structHash);
        address signer = hash.recover(signature);

        // Ensure the signer is the owner of this AuthorizationManager
        require(signer == owner(), "Invalid signature");

        // Use the structHash as a unique identifier for this authorization
        require(!consumedAuthorizations[structHash], "Authorization already consumed");

        // Mark as consumed
        consumedAuthorizations[structHash] = true;

        emit AuthorizationConsumed(structHash, vault, recipient, amount);
        
        return true;
    }
}
