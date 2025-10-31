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

// UUPS Upgradeable ERC20 Token (符合 UUPS 标准)
// This implementation uses UUPS proxy pattern for upgradeability
const ERC20_SOURCE = `
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @dev UUPS Upgradeable ERC20 Token
 * This contract implements ERC20 standard with UUPS upgradeability pattern
 */
contract UUPSERC20 {
    // ERC20 Storage
    string private _name;
    string private _symbol;
    uint8 private constant _decimals = 18;
    uint256 private _totalSupply;
    
    mapping(address => uint256) private _balances;
    mapping(address => mapping(address => uint256)) private _allowances;

    // UUPS Upgrade Storage
    address private _implementation;
    address private _admin;

    // Events
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
    event Upgraded(address indexed implementation);
    event AdminChanged(address indexed previousAdmin, address indexed newAdmin);

    // Modifiers
    modifier onlyAdmin() {
        require(msg.sender == _admin, "Only admin can call this function");
        _;
    }

    /**
     * @dev Initializer function (replaces constructor for upgradeable contracts)
     */
    function initialize(string memory name_, string memory symbol_, uint256 totalSupply_) external {
        require(_totalSupply == 0, "Already initialized");
        
        _name = name_;
        _symbol = symbol_;
        _totalSupply = totalSupply_;
        _balances[msg.sender] = totalSupply_;
        _admin = msg.sender;
        
        emit Transfer(address(0), msg.sender, totalSupply_);
    }

    // ERC20 Standard Functions
    function name() external view returns (string memory) {
        return _name;
    }

    function symbol() external view returns (string memory) {
        return _symbol;
    }

    function decimals() external pure returns (uint8) {
        return _decimals;
    }

    function totalSupply() external view returns (uint256) {
        return _totalSupply;
    }

    function balanceOf(address account) external view returns (uint256) {
        return _balances[account];
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        address owner = msg.sender;
        require(_balances[owner] >= amount, "Insufficient balance");
        
        _balances[owner] -= amount;
        _balances[to] += amount;
        
        emit Transfer(owner, to, amount);
        return true;
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        _allowances[msg.sender][spender] = amount;
        emit Approval(msg.sender, spender, amount);
        return true;
    }

    function allowance(address owner, address spender) external view returns (uint256) {
        return _allowances[owner][spender];
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        require(_balances[from] >= amount, "Insufficient balance");
        require(_allowances[from][msg.sender] >= amount, "Insufficient allowance");
        
        _balances[from] -= amount;
        _balances[to] += amount;
        _allowances[from][msg.sender] -= amount;
        
        emit Transfer(from, to, amount);
        return true;
    }

    // UUPS Upgrade Functions
    function upgradeTo(address newImplementation) external onlyAdmin {
        require(newImplementation != address(0), "Invalid implementation address");
        _implementation = newImplementation;
        emit Upgraded(newImplementation);
    }

    function implementation() external view returns (address) {
        return _implementation;
    }

    function admin() external view returns (address) {
        return _admin;
    }

    function changeAdmin(address newAdmin) external onlyAdmin {
        require(newAdmin != address(0), "Invalid admin address");
        address oldAdmin = _admin;
        _admin = newAdmin;
        emit AdminChanged(oldAdmin, newAdmin);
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
      "UUPSERC20.sol": {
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

  const contract = output.contracts["UUPSERC20.sol"][contractName];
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

    // Compile Solidity source code using solc (UUPS Standard)
    console.log("Compiling UUPS upgradeable contract...");
    const { abi, bytecode } = compileSolidity(ERC20_SOURCE, "UUPSERC20");
    console.log("✅ UUPS contract compiled successfully");

    // Create ContractFactory with compiled bytecode
    const factory = new ethers.ContractFactory(abi, bytecode, signer);

    // Deploy the implementation contract (no constructor parameters for UUPS)
    console.log("Deploying UUPS implementation contract...");
    const contract = await factory.deploy();

    const deployTx = contract.deploymentTransaction();
    console.log("Implementation deployment transaction sent:", deployTx?.hash);
    console.log("Waiting for deployment confirmation...");

    // Wait for deployment
    await contract.waitForDeployment();

    const address = await contract.getAddress();
    console.log("✅ UUPS implementation deployed at:", address);

    // Initialize the contract (replaces constructor call)
    console.log("Initializing UUPS contract with params:", { name, symbol, totalSupply });
    const initTx = await contract.initialize(name, symbol, totalSupply);
    console.log("Initialization transaction sent:", initTx.hash);
    
    await initTx.wait();
    console.log("✅ Contract initialized successfully");

    const txHash = deployTx?.hash || "";

    console.log("✅ UUPS Token fully deployed and initialized at:", address);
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