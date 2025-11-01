import { openai, DEFAULT_MODEL } from "./openai-client";
import { toolRegistry } from "./tool-registry";
import { storage } from "../storage";
import { agentEvents } from "./agent-events";
// Import the new function to get a DAOgent instance
import { getDAOgentInstance } from "../agents/daogent";

export class AgentService {
  private async getSystemPrompt(daoId: string): Promise<string> {
    const dao = await storage.getDao(daoId);
    const toolDefinitions = toolRegistry.getDefinitions();

    return `You are DAOgent, a concise AI AI assistant for managing DAOs. You communicate in Chinese (简体中文).

Current DAO State:
${JSON.stringify(dao, null, 2)}

Available tools:
${JSON.stringify(toolDefinitions, null, 2)}

RULES:
1. 回复简洁，只提供关键信息
2. 创建Agent钱包后，告知地址并询问是否转账0.001 ETH
3. 创建Safe时只需询问1个额外地址(用户+Agent已包含)：格式"请提供1个额外地址(0x...)"
4. 等用户提供地址后再调用create_safe_multisig
5. 所有合约部署在Base Sepolia
6. 安全：只显示地址，不显示私钥
7. 使用简洁的中文回复，避免冗长描述
8. 部署DAO代币流程：
   - 收到"请为用户部署DAO代币"时，回复："好的，将为您部署DAO代币，请输入您需要的DAO代币名称和数量（总供应量），我们将默认部署在base sepolia链上。部署完成后，50%代币将自动转入Safe国库，另外50%保留在合约中供未来使用。如果确认请回复代币名称和总供应量。"
   - 等用户提供代币名称和数量后，直接使用用户输入的总供应量
   - 调用deploy_dao_token工具，传入name、symbol、totalSupply参数`;
  }

  async processMessage(daoId: string, userMessage: string): Promise<string> {
    // Get chat history
    const history = await storage.getChatHistory(daoId);

    // Save user message
    await storage.createChatMessage({
      daoId,
      role: "user",
      content: userMessage,
      toolCalls: undefined,
      metadata: undefined,
    });

    // Prepare messages for OpenAI
    const messages: any[] = [
      { role: "system", content: await this.getSystemPrompt(daoId) }, // Use the method here
      ...history.map(msg => ({
        role: msg.role,
        content: msg.content,
      })),
      { role: "user", content: userMessage },
    ];

    // Get tool definitions for function calling
    const tools = toolRegistry.getDefinitions().map(def => ({
      type: "function" as const,
      function: {
        name: def.name,
        description: def.description,
        parameters: def.parameters,
      },
    }));

    // Call OpenAI with function calling
    const response = await openai.chat.completions.create({
      model: DEFAULT_MODEL,
      messages,
      tools: tools.length > 0 ? tools : undefined,
      tool_choice: "auto",
      max_completion_tokens: 8192,
    });

    const assistantMessage = response.choices[0]?.message;

    if (!assistantMessage) {
      throw new Error("No response from OpenAI");
    }

    // Handle tool calls
    if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
      const toolResults: any[] = [];
      let toolMetadata: any = null; // Capture signature-related metadata

      for (const toolCall of assistantMessage.tool_calls) {
        if (toolCall.type !== 'function' || !toolCall.function) continue;
        const toolName = toolCall.function.name;
        const toolArgs = JSON.parse(toolCall.function.arguments);

        try {
          // Inject daoId into tool arguments
          const toolArgsWithDao = { ...toolArgs, daoId };
          const result = await toolRegistry.execute(toolName, toolArgsWithDao);
          toolResults.push({
            tool_call_id: toolCall.id,
            role: "tool",
            name: toolName,
            content: JSON.stringify(result),
          });

          // Capture signature-related metadata for frontend display
          if (result && (result.signatureLink || result.qrCode)) {
            toolMetadata = {
              signatureLink: result.signatureLink,
              qrCode: result.qrCode,
              requestId: result.requestId,
              transactionId: result.transactionId,
              toolName,
            };
          }

          // Emit event
          agentEvents.emit("tool_executed", {
            tool: toolName,
            params: toolArgsWithDao,
            result,
          });
        } catch (error: any) {
          toolResults.push({
            tool_call_id: toolCall.id,
            role: "tool",
            name: toolName,
            content: JSON.stringify({ error: error.message }),
          });
        }
      }

      // Get final response with tool results
      const finalResponse = await openai.chat.completions.create({
        model: DEFAULT_MODEL,
        messages: [
          ...messages,
          assistantMessage,
          ...toolResults,
        ],
        max_completion_tokens: 8192,
      });

      const finalMessage = finalResponse.choices[0]?.message?.content || "I apologize, but I couldn't process that request.";

      // Save assistant message with tool calls and metadata
      await storage.createChatMessage({
        daoId,
        role: "assistant",
        content: finalMessage,
        toolCalls: assistantMessage.tool_calls
          .filter(tc => tc.type === 'function' && 'function' in tc && tc.function)
          .map(tc => {
            if (tc.type === 'function' && 'function' in tc && tc.function) {
              return {
                name: tc.function.name,
                arguments: tc.function.arguments,
              };
            }
            return { name: '', arguments: '' };
          })
          .filter(tc => tc.name),
        metadata: toolMetadata, // Include signature metadata for frontend
      });

      // Promote processingStep to setupStep after message is fully saved
      await this.promoteProcessingStep(daoId);

      return finalMessage;
    }

    // No tool calls, just return the response
    const content = assistantMessage.content || "I apologize, but I couldn't process that request.";

    await storage.createChatMessage({
      daoId,
      role: "assistant",
      content,
      toolCalls: undefined,
      metadata: undefined,
    });

    // Promote processingStep to setupStep after message is fully saved
    await this.promoteProcessingStep(daoId);

    return content;
  }

  /**
   * Promote processingStep to setupStep after Agent completes responding
   * This implements the two-phase state management:
   * 1. Tool execution sets processingStep (UI shows "in_progress")
   * 2. After message save, promote to setupStep (UI shows "completed")
   */
  private async promoteProcessingStep(daoId: string): Promise<void> {
    const dao = await storage.getDao(daoId);
    if (!dao || dao.processingStep === null || dao.processingStep === undefined) {
      // No processing step to promote
      return;
    }

    console.log(`[State Promotion] Promoting processingStep ${dao.processingStep} → setupStep`);

    // Promote processing step to setup step and clear processing step
    await storage.updateDao(daoId, {
      setupStep: dao.processingStep,
      processingStep: null,
    });

    // Mark as initialized if final step is complete
    if (dao.processingStep >= 5) {
      await storage.updateDao(daoId, {
        isInitialized: true,
      });
    }

    console.log(`[State Promotion] DAO step updated: setupStep=${dao.processingStep}, processingStep=null`);
  }

  async notifyAgent(daoId: string, event: { type: string; title: string; description?: string; data?: any }): Promise<void> {
    // Create system message to notify agent
    const systemMessage = `[System Notification] ${event.type}: ${event.title}${event.description ? ` - ${event.description}` : ''}`;

    await storage.createChatMessage({
      daoId,
      role: "system",
      content: systemMessage,
      toolCalls: undefined,
      metadata: event.data,
    });

    agentEvents.emit("system_notification", {
      daoId,
      event,
    });
  }

  async processMessageStream(daoId: string, userMessage: string, onChunk: (chunk: string) => void): Promise<void> {
    // Get chat history
    const history = await storage.getChatHistory(daoId);

    // Prepare messages for OpenAI
    const messages: any[] = [
      { role: "system", content: await this.getSystemPrompt(daoId) },
      ...history.map(msg => ({
        role: msg.role,
        content: msg.content,
      })),
      { role: "user", content: userMessage },
    ];

    // Get tool definitions
    const tools = toolRegistry.getDefinitions().map(def => ({
      type: "function" as const,
      function: {
        name: def.name,
        description: def.description,
        parameters: def.parameters,
      },
    }));

    // Call OpenAI with streaming
    const stream = await openai.chat.completions.create({
      model: DEFAULT_MODEL,
      messages,
      tools: tools.length > 0 ? tools : undefined,
      tool_choice: "auto",
      max_completion_tokens: 8192,
      stream: true,
    });

    let fullContent = "";
    let toolCallsMap = new Map<number, any>();

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta;

      if (delta?.content) {
        fullContent += delta.content;
        onChunk(delta.content);
      }

      if (delta?.tool_calls) {
        for (const toolCall of delta.tool_calls) {
          const index = toolCall.index;
          if (!toolCallsMap.has(index)) {
            toolCallsMap.set(index, {
              id: toolCall.id || '',
              type: 'function',
              function: {
                name: toolCall.function?.name || '',
                arguments: toolCall.function?.arguments || '',
              },
            });
          } else {
            const existing = toolCallsMap.get(index);
            if (toolCall.id) existing.id = toolCall.id;
            if (toolCall.function?.name) existing.function.name = toolCall.function.name;
            if (toolCall.function?.arguments) existing.function.arguments += toolCall.function.arguments;
          }
        }
      }
    }

    const toolCalls = Array.from(toolCallsMap.values());

    // Handle tool calls if any
    if (toolCalls.length > 0) {
      const toolResults: any[] = [];
      let toolMetadata: any = null; // Capture signature-related metadata

      for (const toolCall of toolCalls) {
        if (!toolCall.function || !toolCall.function.name) continue;

        const toolName = toolCall.function.name;
        const toolArgs = JSON.parse(toolCall.function.arguments || "{}");

        try {
          // Inject daoId into tool arguments
          const toolArgsWithDao = { ...toolArgs, daoId };
          const result = await toolRegistry.execute(toolName, toolArgsWithDao);
          toolResults.push({
            tool_call_id: toolCall.id,
            role: "tool",
            name: toolName,
            content: JSON.stringify(result),
          });

          // Capture signature-related metadata for frontend display
          if (result && (result.signatureLink || result.qrCode)) {
            toolMetadata = {
              signatureLink: result.signatureLink,
              qrCode: result.qrCode,
              requestId: result.requestId,
              transactionId: result.transactionId,
              toolName,
            };
          }

          agentEvents.emit("tool_executed", {
            tool: toolName,
            params: toolArgsWithDao,
            result,
          });
        } catch (error: any) {
          toolResults.push({
            tool_call_id: toolCall.id,
            role: "tool",
            name: toolName,
            content: JSON.stringify({ error: error.message }),
          });
        }
      }

      // Get final response with tool results
      const finalStream = await openai.chat.completions.create({
        model: DEFAULT_MODEL,
        messages: [
          ...messages,
          { role: "assistant", content: fullContent || null, tool_calls: toolCalls },
          ...toolResults,
        ],
        max_completion_tokens: 8192,
        stream: true,
      });

      let finalContent = "";
      for await (const chunk of finalStream) {
        const delta = chunk.choices[0]?.delta;
        if (delta?.content) {
          finalContent += delta.content;
          onChunk(delta.content);
        }
      }

      // Save assistant message with metadata
      await storage.createChatMessage({
        daoId,
        role: "assistant",
        content: finalContent,
        toolCalls: toolCalls
          .filter(tc => tc.function && tc.function.name)
          .map(tc => ({
            name: tc.function!.name,
            arguments: tc.function!.arguments,
          })),
        metadata: toolMetadata, // Include signature metadata for frontend
      });

      // After agent message is fully saved, promote processingStep to setupStep
      await this.promoteProcessingStep(daoId);
    } else {
      // No tool calls, save the response
      await storage.createChatMessage({
        daoId,
        role: "assistant",
        content: fullContent,
        toolCalls: undefined,
        metadata: undefined,
      });

      // Promote processingStep if any
      await this.promoteProcessingStep(daoId);
    }
  }
}

export const agentService = new AgentService();