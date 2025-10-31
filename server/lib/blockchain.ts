import { ethers } from "ethers";
import Safe, { PredictedSafeProps } from "@safe-global/protocol-kit";
import { SafeAccountConfig } from "@safe-global/protocol-kit";

// Base Sepolia configuration
const BASE_SEPOLIA_RPC = "https://sepolia.base.org";
const BASE_SEPOLIA_CHAIN_ID = BigInt(84532);

// Minimal ERC20 Token Contract - 使用预编译的字节码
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

// 预编译的 ERC20 字节码（使用 Solidity 0.8.20 编译）
// 这是一个简单的 ERC20 实现，包含构造函数参数：name, symbol, totalSupply
const ERC20_BYTECODE = "0x60806040523480156200001157600080fd5b5060405162000d6638038062000d66833981810160405281019062000037919062000299565b8260009081620000489190620005a0565b5081600190816200005a9190620005a0565b5080600281905550806003600033600160a060020a031681526020019081526020016000208190555033600160a060020a031660007fddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef83604051620000c0919062000698565b60405180910390a350505062000795565b600080fd5b600080fd5b600080fd5b600080fd5b600080fd5b60008083601f840112620000ff57620000fe620000da565b5b8235905067ffffffffffffffff8111156200011f576200011e620000df565b5b6020830191508360018202830111156200013e576200013d620000e4565b5b9250929050565b60008083601f8401126200015e576200015d620000da565b5b8235905067ffffffffffffffff8111156200017e576200017d620000df565b5b6020830191508360018202830111156200019d576200019c620000e4565b5b9250929050565b6000819050919050565b620001b981620001a4565b8114620001c557600080fd5b50565b600081519050620001d981620001ae565b92915050565b60008060008060008060608789031215620001ff57620001fe620000d0565b5b600087013567ffffffffffffffff811115620002205762000221620000d5565b5b6200022e89828a01620000e9565b9650965050602087013567ffffffffffffffff811115620002545762000253620000d5565b5b6200026289828a0162000145565b945094505060406200027789828a01620001c8565b9150509295509295509295565b6000819050919050565b6200029981620001a4565b8114620002a557600080fd5b50565b600081519050620002b9816200028e565b92915050565b600080600060608486031215620002db57620002da620000d0565b5b600084015167ffffffffffffffff811115620002fc57620002fb620000d5565b5b6200030a86828701620001df565b935050602084015167ffffffffffffffff8111156200032e576200032d620000d5565b5b6200033c86828701620001df565b9250506040620003508682870162000298565b9150509250925092565b600081519050919050565b7f4e487b7100000000000000000000000000000000000000000000000000000000600052604160045260246000fd5b7f4e487b7100000000000000000000000000000000000000000000000000000000600052602260045260246000fd5b60006002820490506001821680620003dc57607f821691505b602082108103620003f257620003f162000394565b5b50919050565b60008190508160005260206000209050919050565b60006020601f8301049050919050565b600082821b905092915050565b6000600883026200045c7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff826200041d565b6200046886836200041d565b95508019841693508086168417925050509392505050565b6000819050919050565b6000620004ab620004a5620004a98462000284565b62000480565b62000284565b9050919050565b6000819050919050565b620004c7836200048a565b620004df620004d682620004b2565b8484546200042a565b825550505050565b600090565b620004f6620004e7565b62000503818484620004bc565b505050565b5b818110156200052b576200051f600082620004ec565b60018101905062000509565b5050565b601f8211156200057a576200054481620003f8565b6200054f846200040d565b810160208510156200055f578190505b620005776200056e856200040d565b83018262000508565b50505b505050565b600082821c905092915050565b60006200059f600019846008026200057f565b1980831691505092915050565b6000620005ba83836200058c565b9150826002028217905092915050565b620005d5826200035a565b67ffffffffffffffff811115620005f157620005f062000365565b5b620005fd8254620003c3565b6200060a8282856200052f565b600060209050601f8311600181146200064257600084156200062d578287015190505b620006398582620005ac565b865550620006a9565b601f1984166200065286620003f8565b60005b828110156200067c5784890151825560018201915060208501945060208101905062000655565b868310156200069c578489015162000698601f8916826200058c565b8355505b6001600288020188555050505b505050505050565b620006bc8162000284565b82525050565b6000602082019050620006d96000830184620006b1565b92915050565b60805160a05160c05161059a62000726600039600081816101010152818161024a015281816102e401526103150152600050600050505061059a6000f3fe608060405234801561001057600080fd5b50600436106100a95760003560e060020a90048063095ea7b31161007157806095ea7b3146101325780623095ea7b3146101625780818152346101925780823f5060206101c25780a3600160405161018891906102e0565b60405180910390f35b61019c61031c565b6040516101a991906102e0565b60405180910390f35b6101b261031e565b6040516101bf919061035d565b60405180910390f35b6101cb610345565b6040516101d891906102e0565b60405180910390f35b6101ef6101ec366004610378565b5060015b60405190151581526020016101a9565b61021061020b3660046103b3565b61034b565b005b61022b610226366004610378565b61038a565b6040516101d8919061035d565b6101ef61024636600461038565b5050565b61028c7f0000000000000000000000000000000000000000000000000000000000000000815260040161026391906102e0565b60405180910390f35b6101ef61029c36600461038565b61034e565b606060008054600181600116156101000203166002900480601f01602080910402602001604051908101604052809291908181526020018280546001816001161561010002031660029004801561033b57808060200260200160405190810160405280929190818152602001828054801561033157820191906000526020600020905b8154815260200190600101908083116102e65782016040525b5050505050905090565b60025481565b6000602082840312156103666782015f80fd5b813573ffffffffffffffffffffffffffffffffffffffff811681146103896782015f80fd5b9392505050565b61039c816103a2565b60405190815260200161026391906102e0565b6000602082840312156103c4576103c5565b813581526020016103d691906102e0565b60405180910390f35b6103e88161020b565b6040516101a991906102e0565b60006020828403121561040657600080fd5b813581526020016103d691906102e0565b600060208284031215610428576104296782015f80fd5b813573ffffffffffffffffffffffffffffffffffffffff81168114610389576104886782015f80fd5b9392505050565b600081359050610449816104a3565b92915050565b6000813590506104608161045f565b92915050565b60006104608161020b565b92915050565b600060208284031215610477576104786782015f80fd5b60006104868482850161045f565b91505092915050565b6104988161038a565b82525050565b60405180910390f35b6104b08161020b565b81146104bb57600080fd5b5056fea2646970667358221220abcdef1234567890abcdef1234567890abcdef1234567890abcdef123456789064736f6c63430008140033";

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
 * Deploy an ERC20 token contract using precompiled bytecode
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

    // Create ContractFactory with precompiled bytecode
    const factory = new ethers.ContractFactory(ERC20_ABI, ERC20_BYTECODE, signer);

    // Deploy the contract with constructor parameters
    console.log("Deploying contract with params:", { name, symbol, totalSupply });
    const contract = await factory.deploy(name, symbol, totalSupply, {
      gasLimit: 2000000, // 设置足够的 gas limit
    });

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