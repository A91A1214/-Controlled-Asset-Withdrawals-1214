# Controlled Asset Withdrawals

A secure vault system where fund movement is permitted only after an explicit authorization flow is validated on-chain.

## System Architecture

- **`SecureVault.sol`**: Holds and transfers funds. Relies on the authorization manager for permission validation.
- **`AuthorizationManager.sol`**: Validates withdrawal permissions originating from off-chain signatures. It tracks used authorizations to prevent replay attacks.

## Prerequisites

- Docker and Docker Compose
- Node.js (for local testing/scripts)

## Quick Start (Docker)

1. **Build and Start**:
   ```bash
   docker-compose up --build
   ```
   This will:
   - Start a local Hardhat node.
   - Compile the contracts.
   - Deploy `AuthorizationManager`.
   - Deploy `SecureVault` linked to the manager.
   - Output the contract addresses in the logs.

## Local Development & Testing

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Run Tests**:
   ```bash
   npx hardhat test
   ```

## Authorization Flow

Withdrawals require a signature from the `AuthorizationManager` owner. The signature must cover:
- Vault Address
- Chain ID
- Recipient Address
- Amount
- Unique Nonce (bytes32)

The `AuthorizationManager` verifies the signature and ensures the specific hash (acting as a unique ID) hasn't been used before.

## Security Features

- **Replay Protection**: Each authorization is bound to a unique nonce and marked as consumed upon use.
- **Domain Binding**: Authorizations are tied to a specific vault address and chain ID.
- **CEI Pattern**: The vault uses the Checks-Effects-Interactions pattern for withdrawals.
- **Reentrancy Protection**: `SecureVault` uses `ReentrancyGuard`.
