const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("SecureVault System", function () {
    let AuthorizationManager, authManager;
    let SecureVault, vault;
    let owner, recipient, otherAccount;

    beforeEach(async function () {
        [owner, recipient, otherAccount] = await ethers.getSigners();

        AuthorizationManager = await ethers.getContractFactory("AuthorizationManager");
        authManager = await AuthorizationManager.deploy();

        SecureVault = await ethers.getContractFactory("SecureVault");
        vault = await SecureVault.deploy(await authManager.getAddress());

        // Deposit some funds into the vault
        await owner.sendTransaction({
            to: await vault.getAddress(),
            value: ethers.parseEther("10.0"),
        });
    });

    async function createSignature(vaultAddr, recipientAddr, amount, nonce) {
        const network = await ethers.provider.getNetwork();
        const chainId = network.chainId;

        const structHash = ethers.keccak256(
            ethers.AbiCoder.defaultAbiCoder().encode(
                ["address", "uint256", "address", "uint256", "bytes32"],
                [vaultAddr, chainId, recipientAddr, amount, nonce]
            )
        );

        const signature = await owner.signMessage(ethers.toBeArray(structHash));
        return signature;
    }

    it("should allow a valid authorized withdrawal", async function () {
        const amount = ethers.parseEther("1.0");
        const nonce = ethers.randomBytes(32);
        const vaultAddr = await vault.getAddress();
        const recipientAddr = recipient.address;

        const signature = await createSignature(vaultAddr, recipientAddr, amount, nonce);

        const initialBalance = await ethers.provider.getBalance(recipientAddr);

        await vault.withdraw(recipientAddr, amount, nonce, signature);

        const finalBalance = await ethers.provider.getBalance(recipientAddr);
        expect(finalBalance - initialBalance).to.equal(amount);
    });

    it("should prevent duplicate withdrawals (replay attack)", async function () {
        const amount = ethers.parseEther("1.0");
        const nonce = ethers.randomBytes(32);
        const vaultAddr = await vault.getAddress();
        const recipientAddr = recipient.address;

        const signature = await createSignature(vaultAddr, recipientAddr, amount, nonce);

        await vault.withdraw(recipientAddr, amount, nonce, signature);

        await expect(
            vault.withdraw(recipientAddr, amount, nonce, signature)
        ).to.be.revertedWith("Authorization already consumed");
    });

    it("should fail if unauthorized signer provides signature", async function () {
        const amount = ethers.parseEther("1.0");
        const nonce = ethers.randomBytes(32);
        const vaultAddr = await vault.getAddress();
        const recipientAddr = recipient.address;

        const network = await ethers.provider.getNetwork();
        const chainId = network.chainId;

        const structHash = ethers.keccak256(
            ethers.AbiCoder.defaultAbiCoder().encode(
                ["address", "uint256", "address", "uint256", "bytes32"],
                [vaultAddr, chainId, recipientAddr, amount, nonce]
            )
        );

        // Sign with otherAccount instead of owner
        const signature = await otherAccount.signMessage(ethers.toBeArray(structHash));

        await expect(
            vault.withdraw(recipientAddr, amount, nonce, signature)
        ).to.be.revertedWith("Invalid signature");
    });

    it("should fail if parameters don't match signature (e.g. amount change)", async function () {
        const amount = ethers.parseEther("1.0");
        const nonce = ethers.randomBytes(32);
        const vaultAddr = await vault.getAddress();
        const recipientAddr = recipient.address;

        const signature = await createSignature(vaultAddr, recipientAddr, amount, nonce);

        // Try to withdraw more than authorized
        const tamperedAmount = ethers.parseEther("2.0");

        await expect(
            vault.withdraw(recipientAddr, tamperedAmount, nonce, signature)
        ).to.be.revertedWith("Invalid signature");
    });

    it("should fail if vault address doesn't match", async function () {
        const amount = ethers.parseEther("1.0");
        const nonce = ethers.randomBytes(32);
        const recipientAddr = recipient.address;

        // Create signature for a different vault address
        const fakeVaultAddr = otherAccount.address;
        const signature = await createSignature(fakeVaultAddr, recipientAddr, amount, nonce);

        await expect(
            vault.withdraw(recipientAddr, amount, nonce, signature)
        ).to.be.revertedWith("Invalid signature");
    });
});
