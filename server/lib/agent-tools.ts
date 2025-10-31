import { ethers } from "ethers";
import { toolRegistry } from "./tool-registry";
import { storage } from "../storage";
import { agentEvents } from "./agent-events";
import {
  createAgentWallet,
  deploySafeMultisig,
  deployERC20Token,
  getBalance,
  getTokenBalance,
  getSigner,
  getProvider // Import getProvider
} from "./blockchain";
import {
  generateSlug,
  generateSignatureUrl,
  generateQRCode,
  createExpirationDate,
} from "./signature-utils";
import QRCode from "qrcode"; // Import QRCode

// Tool: Create Agent Wallet
toolRegistry.register({
  definition: {
    name: "create_agent_wallet",
    description: "Generate a new Ethereum wallet for the AI Agent with a private key and address",
    parameters: {
      type: "object",
      properties: {},
    },
    category: "wallet",
  },
  handler: async (params: { daoId: string }) => {
    const wallet = ethers.Wallet.createRandom();

    // Ensure DAO exists, create if it doesn't
    let dao = await storage.getDao(params.daoId);
    if (!dao) {
      dao = await storage.createDao({
        name: "DAOgent",
        setupStep: 0,
        isInitialized: false,
        network: "base-sepolia",
        agentWalletAddress: undefined,
        agentPrivateKey: undefined,
        safeAddress: undefined,
        safeThreshold: 2,
        safeOwners: undefined,
        tokenAddress: undefined,
        tokenName: undefined,
        tokenSymbol: undefined,
        tokenTotalSupply: undefined,
      }, params.daoId);
    }

    // Update DAO with agent wallet info and mark step as processing
    await storage.updateDao(params.daoId, {
      agentWalletAddress: wallet.address,
      agentPrivateKey: wallet.privateKey,
      processingStep: 1, // Step 1: Agent wallet created (processing)
    });

    // Broadcast workflow update (tool_executed is emitted by agent-service.ts)
    agentEvents.emit("system_notification", {
      daoId: params.daoId,
      event: {
        type: "workflow_updated",
        title: "Agent 钱包已创建",
        description: `钱包地址: ${wallet.address}`,
      },
    });

    // IMPORTANT: Never return private key in the result - it's stored securely in backend
    return {
      address: wallet.address,
      message: `Agent wallet created successfully: ${wallet.address}`,
    };
  },
});

// Tool: Fund Agent Wallet (New Step)
toolRegistry.register({
  definition: {
    name: "fund_agent_wallet",
    description: "Pre-fills information for transferring funds to the Agent account. User confirms to trigger wallet transfer.",
    parameters: {
      type: "object",
      properties: {
        daoId: {
          type: "string",
          description: "DAO ID",
        },
        amount: {
          type: "string",
          description: "Amount to transfer to the Agent wallet (e.g., '0.001 ETH')",
        },
        recipientAddress: {
          type: "string",
          description: "The Agent wallet address to receive funds",
        },
      },
      required: ["daoId", "amount", "recipientAddress"],
    },
    category: "transfer",
  },
  handler: async (params: { daoId: string; amount: string; recipientAddress: string }) => {
    const { daoId, amount, recipientAddress } = params;

    // Generate signature request with link and QR code
    const slug = generateSlug();
    const targetUrl = generateSignatureUrl(slug);
    const qrCodeDataUrl = await generateQRCode(targetUrl);
    const expiresAt = createExpirationDate(24); // 24 hours

    // Get DAO to find admin address
    const dao = await storage.getDao(daoId);
    const adminAddress = dao?.safeOwners?.[0] || "0x0000000000000000000000000000000000000000";

    // Create signature request in storage
    await storage.createSignatureRequest({
      slug,
      daoId,
      signatureType: "admin",
      title: "Fund Agent Wallet",
      description: `Transfer ${amount} to Agent wallet: ${recipientAddress}`,
      targetUrl,
      qrCodeDataUrl,
      relatedId: null,
      requiredSigner: adminAddress,
      requiredSignatures: 1,
      currentSignatures: 0,
      status: "pending",
      expiresAt,
    });

    // Note: We do NOT update processingStep here
    // Step 2 should only be marked complete when user actually completes the transfer

    agentEvents.emit("system_notification", {
      daoId,
      event: {
        type: "workflow_updated",
        title: "转账请求已创建",
        description: `请使用钱包扫描二维码或点击链接完成 ${amount} 转账到 Agent 钱包: ${recipientAddress}`,
      },
    });

    return {
      signatureLink: targetUrl,
      qrCode: qrCodeDataUrl,
      amount,
      recipientAddress,
      message: `✅ 转账请求已创建！\n\n💰 金额: ${amount}\n📮 接收地址: ${recipientAddress}\n\n🔗 签名链接:\n${targetUrl}\n\n请使用钱包扫描二维码或点击链接完成转账。`,
    };
  },
});

// Tool: Create Safe Multisig
toolRegistry.register({
  definition: {
    name: "create_safe_multisig",
    description: "Deploy a Safe multisig wallet with specified owners and threshold (typically 2 users + Agent, threshold: 2)",
    parameters: {
      type: "object",
      properties: {
        owners: {
          type: "array",
          items: { type: "string" },
          description: "Array of owner addresses (must include 2 users + Agent)",
        },
        threshold: {
          type: "number",
          description: "Number of signatures required (default: 2)",
        },
        network: {
          type: "string",
          description: "Network to deploy on (default: sepolia)",
        },
      },
      required: ["owners"],
    },
    category: "multisig",
  },
  handler: async (params: { owners: string[]; threshold?: number; network?: string; daoId: string }) => {
    const { owners, threshold = 2, network = "base-sepolia" } = params;

    // Validate owners
    if (owners.length < 3) {
      throw new Error("At least 3 owners required (2 users + Agent)");
    }

    // Get agent's private key for deployment
    const dao = await storage.getDao(params.daoId);
    if (!dao || !dao.agentPrivateKey) {
      throw new Error("Agent wallet not found. Please create agent wallet first.");
    }

    // Deploy Safe multisig to blockchain
    const { safeAddress, txHash } = await deploySafeMultisig({
      owners,
      threshold,
      deployerPrivateKey: dao.agentPrivateKey,
    });

    // Update DAO with Safe info and mark step as processing
    await storage.updateDao(params.daoId, {
      safeAddress,
      safeOwners: owners,
      safeThreshold: threshold,
      network,
      processingStep: 4, // Step 4: Safe Multisig created (ready for token deployment)
    });

    // Broadcast workflow update (tool_executed is emitted by agent-service.ts)
    agentEvents.emit("system_notification", {
      daoId: params.daoId,
      event: {
        type: "workflow_updated",
        title: "Safe Multisig 已部署",
        description: `Safe 地址: ${safeAddress}${txHash ? `\n交易: ${txHash}` : ''}`,
      },
    });

    return {
      safeAddress,
      owners,
      threshold,
      network,
      txHash,
      message: `Safe multisig deployed at ${safeAddress} with ${owners.length} owners and threshold ${threshold}${txHash ? `. TX: ${txHash}` : ''}`,
    };
  },
});

// Tool: Deploy DAO Token (deployed by Agent wallet, 50% transferred to Safe)
toolRegistry.register({
  definition: {
    name: "deploy_dao_token",
    description: "Deploy DAO token using Agent wallet, then transfer 50% to Safe treasury. Owner is Agent wallet, 50% kept for future development.",
    parameters: {
      type: "object",
      properties: {
        name: {
          type: "string",
          description: "Token name (e.g., 'DAO Token')",
        },
        symbol: {
          type: "string",
          description: "Token symbol (e.g., 'DAO')",
        },
        totalSupply: {
          type: "string",
          description: "Total supply in wei (e.g., '1000000000000000000000000' for 1M tokens)",
        },
      },
      required: ["name", "symbol", "totalSupply"],
    },
    category: "token",
  },
  handler: async (params: { name: string; symbol: string; totalSupply: string; daoId: string }) => {
    const { name, symbol, totalSupply } = params;

    // Get DAO info
    const dao = await storage.getDao(params.daoId);
    if (!dao || !dao.safeAddress) {
      throw new Error("Safe multisig not found. Please complete previous steps first.");
    }

    const safeAddress = dao.safeAddress;

    // Deploy token using Safe wallet (Safe will be initial owner and receive all tokens)
    console.log(`Deploying token ${name} (${symbol}) with total supply: ${totalSupply} to Safe: ${safeAddress}`);

    // For deployment, we need Safe to be the initial owner
    // We'll use Safe's createProxyWithNonce to deploy, but for now use Agent to deploy then transfer ownership
    if (!dao.agentPrivateKey) {
      throw new Error("Agent wallet not found. Cannot deploy token.");
    }

    const { tokenAddress, txHash: deployTxHash } = await deployERC20Token({
      name,
      symbol,
      totalSupply,
      deployerPrivateKey: dao.agentPrivateKey,
    });

    console.log(`Token deployed at ${tokenAddress}, now transferring 50% to Safe...`);

    // Transfer 50% of tokens to Safe treasury, 50% stays in Agent wallet (representing contract reserve)
    const signer = await getSigner(dao.agentPrivateKey);
    const tokenContract = new ethers.Contract(
      tokenAddress,
      [
        "function transfer(address to, uint256 amount) returns (bool)",
        "function balanceOf(address) view returns (uint256)",
      ],
      signer
    );

    // Calculate 50% of total supply
    const halfSupply = BigInt(totalSupply) / BigInt(2);

    // Transfer 50% tokens to Safe
    const transferTx = await tokenContract.transfer(safeAddress, halfSupply.toString());
    console.log(`Transfer transaction sent: ${transferTx.hash}`);

    const transferReceipt = await transferTx.wait();
    console.log(`✅ 50% tokens transferred to Safe. Block: ${transferReceipt?.blockNumber}`);

    // Update DAO with token info and mark step as processing
    await storage.updateDao(params.daoId, {
      tokenAddress,
      tokenName: name,
      tokenSymbol: symbol,
      tokenTotalSupply: totalSupply,
      processingStep: 4,
    });

    agentEvents.emit("system_notification", {
      daoId: params.daoId,
      event: {
        type: "workflow_updated",
        title: "DAO Token 已部署",
        description: `Token ${symbol} 地址: ${tokenAddress}\n部署交易: ${deployTxHash}\n转移交易: ${transferTx.hash}\n50%代币已转入 Safe 金库，50%保留在合约中`,
      },
    });

    return {
      tokenAddress,
      name,
      symbol,
      totalSupply,
      deployTxHash,
      transferTxHash: transferTx.hash,
      safeAddress,
      treasuryAmount: halfSupply.toString(),
      contractReserve: halfSupply.toString(),
      message: `✅ 代币部署成功！\n\n📝 Token: ${name} (${symbol})\n📍 合约地址: ${tokenAddress}\n💎 总供应量: ${ethers.formatUnits(totalSupply, 18)} tokens\n\n💰 分配方案:\n• Safe国库: ${ethers.formatUnits(halfSupply.toString(), 18)} tokens (50%)\n• 合约储备: ${ethers.formatUnits(halfSupply.toString(), 18)} tokens (50%，保留在Agent钱包地址供未来使用)\n\n🔗 部署交易: ${deployTxHash}\n🔗 转账交易: ${transferTx.hash}\n\n✨ 代币已成功部署！50%已安全转入Safe国库，另外50%保留在合约中供未来开发使用。`,
    };
  },
});

// Tool: Create Transfer Proposal
toolRegistry.register({
  definition: {
    name: "create_transfer_proposal",
    description: "Create a multisig transaction proposal for transferring tokens from the Safe treasury",
    parameters: {
      type: "object",
      properties: {
        daoId: {
          type: "string",
          description: "DAO ID",
        },
        to: {
          type: "string",
          description: "Recipient address",
        },
        amount: {
          type: "string",
          description: "Amount to transfer in wei",
        },
        token: {
          type: "string",
          description: "Token address (use '0x0' for ETH)",
        },
        description: {
          type: "string",
          description: "Description of the transfer",
        },
      },
      required: ["daoId", "to", "amount", "token"],
    },
    category: "transfer",
  },
  handler: async (params: { daoId: string; to: string; amount: string; token: string; description?: string }) => {
    const { daoId, to, amount, token, description } = params;

    // Create multisig transaction
    const tokenDecimals = 18; // Standard ERC20 decimals

    // For token transfers, encode the transfer function call
    let txData = "0x";
    let txValue = params.amount;
    let txTo = params.to;

    if (token) {
      // ERC20 transfer: call token.transfer(recipient, amount)
      const tokenContract = new ethers.Contract(
        token,
        ["function transfer(address to, uint256 amount) returns (bool)"],
        await getProvider()
      );

      // Encode the transfer call
      txData = tokenContract.interface.encodeFunctionData("transfer", [
        params.to,
        params.amount
      ]);

      txTo = token; // Transaction goes to token contract
      txValue = "0"; // No ETH value for token transfers
    }

    const transaction = await storage.createMultisigTransaction({
      daoId: params.daoId,
      to: txTo,
      value: txValue,
      data: txData,
      description: params.description,
      metadata: token ? {
        tokenAddress: token,
        recipientAddress: params.to,
      } : undefined,
    });


    // Generate signature request with link and QR code
    const slug = generateSlug();
    const targetUrl = generateSignatureUrl(slug);
    const qrCodeDataUrl = await generateQRCode(targetUrl);
    const expiresAt = createExpirationDate(5); // 5 hours

    // Get DAO info for required signatures
    const dao = await storage.getDao(daoId);
    const requiredSignatures = dao?.safeThreshold || 2;

    // Create signature request in storage
    await storage.createSignatureRequest({
      slug,
      daoId,
      signatureType: "multisig",
      title: "Transfer Proposal",
      description: `Transfer ${ethers.formatEther(amount)} ETH to ${to}`,
      targetUrl,
      qrCodeDataUrl,
      relatedId: transaction.id, // Link to multisig transaction
      requiredSigner: null, // Multiple signers
      requiredSignatures,
      currentSignatures: 0,
      status: "pending",
      expiresAt,
    });

    agentEvents.emit("transaction_created", {
      transactionId: transaction.id,
      daoId,
    });

    // Broadcast workflow update with signing link
    agentEvents.emit("system_notification", {
      daoId: params.daoId,
      event: {
        type: "transaction_created",
        title: "Transfer Proposal Created",
        description: `Transaction ID: ${transaction.id}\nSign at: ${targetUrl}`,
      },
    });

    // Get DAO to determine token symbol
    const dao = await storage.getDao(daoId);
    const tokenSymbol = token === "0x0" ? "ETH" : (dao?.tokenSymbol || "TOKEN");
    const displayAmount = ethers.formatUnits(amount, token === "0x0" ? 18 : (dao?.tokenDecimals || 18));

    return {
      transactionId: transaction.id,
      to,
      amount,
      token,
      expiresIn: "5 hours",
      signatureLink: targetUrl,
      qrCode: qrCodeDataUrl,
      requiredSignatures,
      message: `✅ Transfer proposal created successfully!\n\n📝 Transaction ID: ${transaction.id}\n💰 Amount: ${displayAmount} ${tokenSymbol}\n📮 To: ${to}\n⏱️ Expires in: 5 hours\n🔐 Required signatures: ${requiredSignatures}\n\n🔗 Signature Link:\n${targetUrl}\n\nShare this link with other Safe owners to collect signatures. Once ${requiredSignatures} signatures are collected, I will automatically sign and execute the transaction.`,
    };
  },
});

// Tool: Get DAO Status
toolRegistry.register({
  definition: {
    name: "get_dao_status",
    description: "Retrieve current DAO configuration and status information",
    parameters: {
      type: "object",
      properties: {
        daoId: {
          type: "string",
          description: "DAO ID",
        },
      },
      required: ["daoId"],
    },
    category: "query",
  },
  handler: async (params: { daoId: string }) => {
    const dao = await storage.getDao(params.daoId);

    if (!dao) {
      throw new Error(`DAO not found: ${params.daoId}`);
    }

    // Update DAO status to reflect initialization if all steps are complete
    if (dao.setupStep === 4 && !dao.isInitialized) { // Check for step 4 completion
      await storage.updateDao(params.daoId, { isInitialized: true });
    }

    return {
      name: dao.name,
      agentWallet: dao.agentWalletAddress,
      safeAddress: dao.safeAddress,
      safeThreshold: dao.safeThreshold,
      safeOwners: dao.safeOwners,
      token: {
        address: dao.tokenAddress,
        name: dao.tokenName,
        symbol: dao.tokenSymbol,
      },
      setupStep: dao.setupStep,
      isInitialized: dao.isInitialized,
      network: dao.network,
    };
  },
});

// Tool: Get Treasury Balance
toolRegistry.register({
  definition: {
    name: "get_treasury_balance",
    description: "Query the Safe treasury to get current asset balances from blockchain",
    parameters: {
      type: "object",
      properties: {
        safeAddress: {
          type: "string",
          description: "Safe multisig address",
        },
        daoId: {
          type: "string",
          description: "DAO ID to get token info",
        },
      },
      required: ["safeAddress"],
    },
    category: "query",
  },
  handler: async (params: { safeAddress: string; daoId?: string }) => {
    const { safeAddress, daoId } = params;

    // Get ETH balance from blockchain
    const ethBalance = await getBalance(safeAddress);
    const ethBalanceWei = ethers.parseEther(ethBalance).toString();

    const assets = [
      {
        address: "0x0",
        symbol: "ETH",
        name: "Ethereum",
        balance: ethBalanceWei,
        decimals: 18,
        valueUSD: 0, // Price oracle not implemented
      },
    ];

    // If DAO has a deployed token, get its balance too
    if (daoId) {
      const dao = await storage.getDao(daoId);
      if (dao?.tokenAddress) {
        const tokenBalance = await getTokenBalance(dao.tokenAddress, safeAddress);
        const tokenBalanceWei = ethers.parseUnits(tokenBalance, 18).toString();

        assets.push({
          address: dao.tokenAddress,
          symbol: dao.tokenSymbol || "TOKEN",
          name: dao.tokenName || "DAO Token",
          balance: tokenBalanceWei,
          decimals: 18,
          valueUSD: 0,
        });
      }
    }

    const totalValueUSD = assets.reduce((sum, asset) => sum + (asset.valueUSD || 0), 0);

    return {
      safeAddress,
      totalValueUSD,
      assets,
    };
  },
});



// Tool: Request Admin Signature
toolRegistry.register({
  definition: {
    name: "request_admin_signature",
    description: "Request a signature from the DAO admin for authorization. This creates a dedicated signature page with link and QR code that can be shared.",
    parameters: {
      type: "object",
      properties: {
        daoId: {
          type: "string",
          description: "DAO ID",
        },
        title: {
          type: "string",
          description: "Title of the signature request",
        },
        description: {
          type: "string",
          description: "Detailed description of what is being authorized",
        },
        requiredSigner: {
          type: "string",
          description: "Ethereum address of the admin who must sign (optional, defaults to first Safe owner)",
        },
        expiresInHours: {
          type: "number",
          description: "Number of hours until the request expires (default: 24)",
        },
      },
      required: ["daoId", "title", "description"],
    },
    category: "utility",
  },
  handler: async (params: {
    daoId: string;
    title: string;
    description: string;
    requiredSigner?: string;
    expiresInHours?: number;
  }) => {
    const { daoId, title, description, requiredSigner, expiresInHours = 24 } = params;

    // Get DAO to find admin address
    const dao = await storage.getDao(daoId);
    if (!dao) {
      throw new Error(`DAO not found: ${daoId}`);
    }

    // Determine the required signer (use provided address or first Safe owner)
    const signerAddress = requiredSigner || dao.safeOwners?.[0];
    if (!signerAddress) {
      throw new Error("No admin address available");
    }

    // Generate unique slug and URLs
    const slug = generateSlug();
    const targetUrl = generateSignatureUrl(slug);
    const qrCodeDataUrl = await generateQRCode(targetUrl);
    const expiresAt = createExpirationDate(expiresInHours);

    // Create signature request in storage
    const signatureRequest = await storage.createSignatureRequest({
      slug,
      daoId,
      signatureType: "admin",
      title,
      description,
      targetUrl,
      qrCodeDataUrl,
      relatedId: null,
      requiredSignatures: 1,
      currentSignatures: 0,
      status: "pending",
      expiresAt,
      requiredSigner: signerAddress,
    });

    // Broadcast notification
    agentEvents.emit("system_notification", {
      daoId,
      event: {
        type: "signature_requested",
        title: "Admin Signature Required",
        description: `${title}\n\nSign at: ${targetUrl}`,
      },
    });

    return {
      requestId: signatureRequest.id,
      title,
      description,
      signatureLink: targetUrl,
      qrCode: qrCodeDataUrl,
      requiredSigner: signerAddress,
      expiresAt: expiresAt.toISOString(),
      status: "pending",
      message: `✅ Signature request created!\n\n📋 Title: ${title}\n📝 Description: ${description}\n\n🔐 Required signer: ${signerAddress.slice(0, 6)}...${signerAddress.slice(-4)}\n⏱️ Expires: ${expiresAt.toLocaleString()}\n\n🔗 Signature Link:\n${targetUrl}\n\nThe admin can scan the QR code or click the link above to sign.`,
    };
  },
});