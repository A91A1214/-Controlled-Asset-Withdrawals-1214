#!/bin/sh

# Start Hardhat node in the background
echo "Starting local Hardhat node..."
npx hardhat node &
NODE_PID=$!

# Wait for the node to be ready
echo "Waiting for node to start..."
until nc -z localhost 8545; do
  sleep 1
done
echo "Node is up!"

# Deploy contracts
echo "Deploying contracts..."
npx hardhat run scripts/deploy.js --network localhost

# Keep the container running and show logs
echo "Contracts deployed. Keeping node running..."
wait $NODE_PID
