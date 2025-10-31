import { ethers } from "ethers";
import Safe, { PredictedSafeProps } from "@safe-global/protocol-kit";
import { SafeAccountConfig } from "@safe-global/protocol-kit";
import solc from "solc";

// Base Sepolia configuration
const BASE_SEPOLIA_RPC = "https://sepolia.base.org";
const BASE_SEPOLIA_CHAIN_ID = BigInt(84532);

// Standard ERC20 ABI (OpenZeppelin compatible)
const ERC20_ABI = [
  "constructor(string name, string symbol, uint256 totalSupply)",
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function totalSupply() view returns (uint256)",
  "function balanceOf(address) view returns (uint256)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function transferFrom(address from, address to, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "event Transfer(address indexed from, address indexed to, uint256 value)",
  "event Approval(address indexed owner, address indexed spender, uint256 value)"
];

// Solidity source code for ERC20 token (will be compiled on-the-fly)
// This is the STANDARD way to deploy contracts
const ERC20_SOURCE = `
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract SimpleERC20 {
    string public name;
    string public symbol;
    uint8 public constant decimals = 18;
    uint256 public totalSupply;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    constructor(string memory _name, string memory _symbol, uint256 _totalSupply) {
        name = _name;
        symbol = _symbol;
        totalSupply = _totalSupply;
        balanceOf[msg.sender] = _totalSupply;
        emit Transfer(address(0), msg.sender, _totalSupply);
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        require(balanceOf[msg.sender] >= amount, "Insufficient balance");
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        emit Transfer(msg.sender, to, amount);
        return true;
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        emit Approval(msg.sender, spender, amount);
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        require(balanceOf[from] >= amount, "Insufficient balance");
        require(allowance[from][msg.sender] >= amount, "Insufficient allowance");
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        allowance[from][msg.sender] -= amount;
        emit Transfer(from, to, amount);
        return true;
    }
}
`;

export async function getProvider(): Promise<ethers.JsonRpcProvider> {
  return new ethers.JsonRpcProvider(BASE_SEPOLIA_RPC);
}

export async function getSigner(privateKey: string): Promise<ethers.Wallet> {
  const provider = await getProvider();
  return new ethers.Wallet(privateKey, provider);
}

/**
 * Deploy a Safe multisig wallet using Safe Protocol Kit
 */
export async function deploySafeMultisig(params: {
  owners: string[];
  threshold: number;
  deployerPrivateKey: string;
}): Promise<{ safeAddress: string; txHash: string | undefined }> {
  try {
    const { owners, threshold, deployerPrivateKey } = params;

    console.log("Deploying Safe with owners:", owners, "threshold:", threshold);

    // Configure Safe account
    const safeAccountConfig: SafeAccountConfig = {
      owners,
      threshold,
    };

    // Create predicted Safe configuration
    const predictedSafe: PredictedSafeProps = {
      safeAccountConfig,
    };

    // Initialize Protocol Kit with predicted Safe
    const protocolKit = await Safe.init({
      provider: BASE_SEPOLIA_RPC,
      signer: deployerPrivateKey,
      predictedSafe,
    });

    // Get predicted Safe address (before deployment)
    const predictedSafeAddress = await protocolKit.getAddress();
    console.log("Predicted Safe address:", predictedSafeAddress);

    // Check if Safe is already deployed
    const isDeployed = await protocolKit.isSafeDeployed();
    if (isDeployed) {
      console.log("Safe already deployed at:", predictedSafeAddress);
      return {
        safeAddress: predictedSafeAddress,
        txHash: undefined,
      };
    }

    // Create deployment transaction
    const deploymentTransaction = await protocolKit.createSafeDeploymentTransaction();
    console.log("Deployment transaction created");

    // Get signer to execute deployment
    const signer = await getSigner(deployerPrivateKey);

    // Check balance before deployment
    const balance = await signer.provider!.getBalance(signer.address);
    console.log("Deployer balance:", ethers.formatEther(balance), "ETH");

    if (balance === BigInt(0)) {
      throw new Error(
        `Insufficient balance to deploy Safe. Get testnet ETH from https://www.coinbase.com/faucets/base-ethereum-sepolia-faucet`
      );
    }

    // Estimate gas for deployment (Safe deployments typically need 1.4-1.8M gas on Base Sepolia)
    const estimatedGas = await signer.estimateGas({
      to: deploymentTransaction.to,
      value: BigInt(deploymentTransaction.value),
      data: deploymentTransaction.data as `0x${string}`,
    });

    // Add 20% buffer to estimated gas
    const gasLimit = (estimatedGas * BigInt(120)) / BigInt(100);
    console.log("Estimated gas:", estimatedGas.toString(), "Using gas limit:", gasLimit.toString());

    // Execute deployment
    const txResponse = await signer.sendTransaction({
      to: deploymentTransaction.to,
      value: BigInt(deploymentTransaction.value),
      data: deploymentTransaction.data as `0x${string}`,
      gasLimit,
    });

    console.log("Safe deployment transaction sent:", txResponse.hash);

    // Wait for confirmation
    const receipt = await txResponse.wait();
    console.log("Safe deployed! Block:", receipt?.blockNumber);

    return {
      safeAddress: predictedSafeAddress,
      txHash: txResponse.hash,
    };
  } catch (error) {
    console.error("Error deploying Safe:", error);
    throw new Error(
      `Failed to deploy Safe multisig: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}

/**
 * Compile Solidity source code using solc compiler
 */
function compileSolidity(source: string, contractName: string): { abi: any[]; bytecode: string } {
  const input = {
    language: "Solidity",
    sources: {
      "SimpleERC20.sol": {
        content: source,
      },
    },
    settings: {
      outputSelection: {
        "*": {
          "*": ["abi", "evm.bytecode"],
        },
      },
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  };

  const output = JSON.parse(solc.compile(JSON.stringify(input)));

  // Check for errors
  if (output.errors) {
    const errors = output.errors.filter((e: any) => e.severity === "error");
    if (errors.length > 0) {
      console.error("Solidity compilation errors:", errors);
      throw new Error(`Compilation failed: ${errors[0].message}`);
    }
  }

  const contract = output.contracts["SimpleERC20.sol"][contractName];
  if (!contract) {
    throw new Error(`Contract ${contractName} not found in compilation output`);
  }

  return {
    abi: contract.abi,
    bytecode: contract.evm.bytecode.object,
  };
}

/**
 * Deploy an ERC20 token contract using standard Solidity compilation
 * This is the STANDARD and SECURE way to deploy smart contracts
 */
export async function deployERC20Token(params: {
  name: string;
  symbol: string;
  totalSupply: string;
  deployerPrivateKey: string;
}): Promise<{ tokenAddress: string; txHash: string }> {
  try {
    const { name, symbol, totalSupply, deployerPrivateKey } = params;

    console.log("Deploying ERC20:", name, symbol, "supply:", totalSupply);

    const signer = await getSigner(deployerPrivateKey);

    // Check balance
    const balance = await signer.provider!.getBalance(signer.address);
    console.log("Deployer balance:", ethers.formatEther(balance), "ETH");

    if (balance === BigInt(0)) {
      throw new Error(
        `Insufficient balance to deploy token. Get testnet ETH from https://www.coinbase.com/faucets/base-ethereum-sepolia-faucet`
      );
    }

    // Compile Solidity source code using solc (STANDARD approach)
    console.log("Compiling Solidity contract...");
    const { abi, bytecode } = compileSolidity(ERC20_SOURCE, "SimpleERC20");
    console.log("✅ Contract compiled successfully");

    // Create ContractFactory with compiled bytecode
    const factory = new ethers.ContractFactory(abi, bytecode, signer);

    // Deploy the contract with constructor parameters
    console.log("Deploying contract with params:", { name, symbol, totalSupply });
    const contract = await factory.deploy(name, symbol, totalSupply);

    const deployTx = contract.deploymentTransaction();
    console.log("Transaction sent:", deployTx?.hash);
    console.log("Waiting for confirmation...");

    // Wait for deployment
    await contract.waitForDeployment();

    const address = await contract.getAddress();
    const txHash = deployTx?.hash || "";

    console.log("✅ Token deployed at:", address);
    console.log("Transaction hash:", txHash);

    return {
      tokenAddress: address,
      txHash,
    };
  } catch (error) {
    console.error("Error deploying ERC20 token:", error);
    throw new Error(
      `Failed to deploy ERC20 token: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}

/**
 * Get ETH balance of an address
 */
export async function getBalance(address: string): Promise<string> {
  const provider = await getProvider();
  const balance = await provider.getBalance(address);
  return ethers.formatEther(balance);
}

/**
 * Get ERC20 token balance
 */
export async function getTokenBalance(
  tokenAddress: string,
  holderAddress: string
): Promise<string> {
  try {
    const provider = await getProvider();
    const contract = new ethers.Contract(
      tokenAddress,
      [
        "function balanceOf(address) view returns (uint256)",
        "function decimals() view returns (uint8)",
      ],
      provider
    );

    const balance = await contract.balanceOf(holderAddress);
    const decimals = await contract.decimals();

    return ethers.formatUnits(balance, decimals);
  } catch (error) {
    console.error("Error getting token balance:", error);
    return "0";
  }
}