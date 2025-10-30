import { openai, DEFAULT_MODEL } from "./openai-client";
import { toolRegistry } from "./tool-registry";
import { storage } from "../storage";
import { agentEvents } from "./agent-tools";

export class AgentService {
  private async getSystemPrompt(daoId: string): Promise<string> {
    const dao = await storage.getDao(daoId);
    const toolDefinitions = toolRegistry.getDefinitions();

    return `You are DAOgent, an AI assistant for managing DAOs. You communicate in Chinese (简体中文).
You help users set up and manage their DAO by:
- Creating agent wallets
- Setting up Safe multisig wallets (deployed on Base Sepolia)
- Deploying DAO tokens (on Base Sepolia)
- Managing treasury
- Creating transfer proposals

Current DAO State:
${JSON.stringify(dao, null, 2)}

Available tools:
${JSON.stringify(toolDefinitions, null, 2)}

IMPORTANT INSTRUCTIONS:
1. After creating an Agent wallet, IMMEDIATELY ask the user if they want to transfer 0.001 ETH to the Agent wallet. Say something like:
   "Agent钱包已创建！地址：[address]。为了在区块链上执行操作，Agent钱包需要一些测试ETH。是否现在转账0.001 ETH到Agent钱包？（需要先连接您的管理员钱包）"
2. When creating a Safe multisig wallet, the user's connected admin wallet and agent wallet are already included. You only need to ask for ONE additional Ethereum address.
3. The format should be like: "请提供1个额外的以太坊地址作为Safe多签钱包的第三个所有者(格式:0x...)"
4. Wait for the user to provide the address before calling the create_safe_multisig tool.
5. All contracts will be deployed on Base Sepolia network.
6. Respond in Chinese and be friendly and helpful.
7. SECURITY: NEVER display private keys to the user. Only show wallet addresses. Private keys are stored securely in the backend.
8. When a wallet is created, only mention the address, never the private key.`;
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

      // Save assistant message with tool calls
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
        metadata: undefined,
      });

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

    return content;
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

      // Save assistant message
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
        metadata: undefined,
      });
    } else {
      // No tool calls, save the response
      await storage.createChatMessage({
        daoId,
        role: "assistant",
        content: fullContent,
        toolCalls: undefined,
        metadata: undefined,
      });
    }
  }
}

export const agentService = new AgentService();