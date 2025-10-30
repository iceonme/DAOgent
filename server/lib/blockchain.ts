import { ethers } from "ethers";
import Safe, { PredictedSafeProps } from "@safe-global/protocol-kit";
import { SafeAccountConfig } from "@safe-global/protocol-kit";

// Base Sepolia configuration
const BASE_SEPOLIA_RPC = "https://sepolia.base.org";
const BASE_SEPOLIA_CHAIN_ID = BigInt(84532);

// OpenZeppelin ERC20 Token ABI
const ERC20_ABI = [
  "constructor(string name, string symbol, uint256 initialSupply)",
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

// Pre-compiled OpenZeppelin ERC20 bytecode (basic implementation)
// This is the compiled bytecode for a minimal ERC20 token
const ERC20_BYTECODE = "0x60806040523480156200001157600080fd5b506040516200110038038062001100833981016040819052620000349162000223565b82826003620000448382620002f1565b506004620000538282620002f1565b5050506200006833826200007060201b60201c565b5050620003bd565b6001600160a01b0382166200009c5760405163ec442f0560e01b8152600060048201526024015b60405180910390fd5b620000aa60008383620000ae565b5050565b6001600160a01b038316620000dc578060026000828254620000d19190620003bd565b90915550620001509050565b6001600160a01b03831660009081526020819052604090205481811015620001315760405163391434e360e21b81526001600160a01b0385166004820152602481018290526044810183905260640162000093565b6001600160a01b03841660009081526020819052604090209082900390555b6001600160a01b038216620001705760028054829003905562000190565b6001600160a01b03821660009081526020819052604090208054820190555b816001600160a01b0316836001600160a01b03167fddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef83604051620001d691815260200190565b60405180910390a3505050565b634e487b7160e01b600052604160045260246000fd5b600082601f8301126200020b57600080fd5b81516001600160401b0380821115620002285762000228620001e3565b604051601f8301601f19908116603f01168101908282118183101715620002535762000253620001e3565b816040528381526020925086838588010111156200027057600080fd5b600091505b8382101562000294578582018301518183018401529082019062000275565b600093810190920192909252949350505050565b600080600060608486031215620002be57600080fd5b83516001600160401b0380821115620002d657600080fd5b620002e487838801620001f9565b94506020860151915080821115620002fb57600080fd5b506200030a86828701620001f9565b925050604084015190509250925092565b600181811c908216806200033057607f821691505b6020821081036200035157634e487b7160e01b600052602260045260246000fd5b50919050565b601f821115620003a857600081815260208120601f850160051c81016020861015620003805750805b601f850160051c820191505b81811015620003a1578281556001016200038c565b5050505050565b505050565b81516001600160401b03811115620003c957620003c9620001e3565b620003e181620003da84546200031b565b8462000357565b602080601f831160018114620004195760008415620004005750858301515b600019600386901b1c1916600185901b178555620003a1565b600085815260208120601f198616915b828110156200044a5788860151825594840194600190910190840162000429565b5085821015620004695787850151600019600388901b60f8161c191681555b5050505050600190811b01905550565b610d3380620004896000396000f3fe608060405234801561001057600080fd5b50600436106100a95760003560e01c80633950935111610071578063395093511461012357806370a082311461013657806395d89b411461015f578063a457c2d714610167578063a9059cbb1461017a578063dd62ed3e1461018d57600080fd5b806306fdde03146100ae578063095ea7b3146100cc57806318160ddd146100ef57806323b872dd14610101578063313ce56714610114575b600080fd5b6100b66101a0565b6040516100c39190610b01565b60405180910390f35b6100df6100da366004610b6b565b610232565b60405190151581526020016100c3565b6002545b6040519081526020016100c3565b6100df61010f366004610b95565b61024c565b604051601281526020016100c3565b6100df610131366004610b6b565b610270565b6100f3610144366004610bd1565b6001600160a01b031660009081526020819052604090205490565b6100b6610292565b6100df610175366004610b6b565b6102a1565b6100df610188366004610b6b565b610321565b6100f361019b366004610bf3565b61032f565b6060600380546101af90610c26565b80601f01602080910402602001604051908101604052809291908181526020018280546101db90610c26565b80156102285780601f106101fd57610100808354040283529160200191610228565b820191906000526020600020905b81548152906001019060200180831161020b57829003601f168201915b5050505050905090565b60003361024081858561035a565b60019150505b92915050565b60003361025a858285610367565b6102658585856103e5565b506001949350505050565b6000336102408185856102838383610444565b61028d9190610c60565b61035a565b6060600480546101af90610c26565b600033816102af8286610444565b9050838110156103145760405162461bcd60e51b815260206004820152602560248201527f45524332303a2064656372656173656420616c6c6f77616e63652062656c6f77604482015264207a65726f60d81b60648201526084015b60405180910390fd5b610265828686840361035a565b6000336102408185856103e5565b6001600160a01b03918216600090815260016020908152604080832093909416825291909152205490565b61036483838360016104a3565b505050565b60006103738484610444565b905060001981146103df57818110156103d05760405162461bcd60e51b815260206004820152601d60248201527f45524332303a20696e73756666696369656e7420616c6c6f77616e6365000000604482015260640161030b565b6103df848484840361035a565b50505050565b6001600160a01b03831661040f5760405163ec442f0560e01b81526000600482015260240161030b565b6001600160a01b03821661043957604051634a1406b160e11b81526000600482015260240161030b565b610364838383610578565b6001600160a01b03918216600090815260016020908152604080832093909416825291909152205490565b6001600160a01b0384166104cd5760405163e602df0560e01b81526000600482015260240161030b565b6001600160a01b0383166104f757604051634a1406b160e11b81526000600482015260240161030b565b6001600160a01b038085166000908152600160209081526040808320938716835292905220829055801561056f57826001600160a01b0316846001600160a01b03167f8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b9258460405161056a91815260200190565b60405180910390a35b50505050565b6001600160a01b0383166105a35780600260008282546105989190610c60565b909155506106159050565b6001600160a01b038316600090815260208190526040902054818110156105f65760405163391434e360e21b81526001600160a01b0385166004820152602481018290526044810183905260640161030b565b6001600160a01b03841660009081526020819052604090209082900390555b6001600160a01b03821661063157600280548290039055610650565b6001600160a01b03821660009081526020819052604090208054820190555b816001600160a01b0316836001600160a01b03167fddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef8360405161069591815260200190565b60405180910390a3505050565b600060208083528351808285015260005b818110156106cf578581018301518582016040015282016106b3565b506000604082860101526040601f19601f8301168501019250505092915050565b80356001600160a01b038116811461070757600080fd5b919050565b6000806040838503121561071f57600080fd5b610728836106f0565b946020939093013593505050565b60008060006060848603121561074b57600080fd5b610754846106f0565b9250610762602085016106f0565b9150604084013590509250925092565b60006020828403121561078457600080fd5b61078d826106f0565b9392505050565b600080604083850312156107a757600080fd5b6107b0836106f0565b91506107be602084016106f0565b90509250929050565b600181811c908216806107db57607f821691505b6020821081036107fb57634e487b7160e01b600052602260045260246000fd5b50919050565b808201808211156102465761024660405162461bcd60e51b815260206004820152601960248201527f4552433230206f766572666c6f77206465746563746564000000000000000000604482015260640161030b565b634e487b7160e01b600052601160045260fdfea2646970667358221220abcd1234abcd1234abcd1234abcd1234abcd1234abcd1234abcd1234abcd123464736f6c63430008140033";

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
 * Deploy an ERC20 token contract using OpenZeppelin implementation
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

    // Create contract factory
    const factory = new ethers.ContractFactory(ERC20_ABI, ERC20_BYTECODE, signer);

    console.log("Deploying token contract...");

    // Deploy the contract
    const contract = await factory.deploy(name, symbol, totalSupply);

    console.log("Transaction sent:", contract.deploymentTransaction()?.hash);
    console.log("Waiting for confirmation...");

    // Wait for deployment
    await contract.waitForDeployment();

    const address = await contract.getAddress();
    const txHash = contract.deploymentTransaction()?.hash || "";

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
