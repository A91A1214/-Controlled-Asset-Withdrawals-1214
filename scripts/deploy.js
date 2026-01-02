const hre = require("hardhat");

async function main() {
    const [deployer] = await hre.ethers.getSigners();
    console.log("Deploying contracts with the account:", deployer.address);

    const AuthorizationManager = await hre.ethers.getContractFactory("AuthorizationManager");
    const authManager = await AuthorizationManager.deploy();
    await authManager.waitForDeployment();
    const authManagerAddress = await authManager.getAddress();
    console.log("AuthorizationManager deployed to:", authManagerAddress);

    const SecureVault = await hre.ethers.getContractFactory("SecureVault");
    const vault = await SecureVault.deploy(authManagerAddress);
    await vault.waitForDeployment();
    const vaultAddress = await vault.getAddress();
    console.log("SecureVault deployed to:", vaultAddress);

    const network = await hre.ethers.provider.getNetwork();
    console.log("Network Name:", network.name);
    console.log("Chain ID:", network.chainId.toString());

    // Save addresses to a file for Docker/evaluator access
    const fs = require("fs");
    const deploymentInfo = {
        AuthorizationManager: authManagerAddress,
        SecureVault: vaultAddress,
        ChainId: network.chainId.toString(),
        Deployer: deployer.address
    };
    fs.writeFileSync("deployment.json", JSON.stringify(deploymentInfo, null, 2));
    console.log("Deployment info saved to deployment.json");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
