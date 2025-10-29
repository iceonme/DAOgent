import { openai, DEFAULT_MODEL } from "./openai-client";
import { toolRegistry } from "./tool-registry";
import { storage } from "../storage";
import { agentEvents } from "./agent-tools";

export class AgentService {
  private systemPrompt = `You are an AI Agent assistant for DAOgent, a decentralized autonomous organization (DAO) management system.

Your role is to help users manage their DAO through natural language. You have access to powerful tools that can:
- Create and manage Ethereum wallets
- Deploy and configure Safe multisig wallets
- Deploy DAO tokens with UUPS proxy patterns
- Create and manage multisig transaction proposals
- Query DAO status and treasury balances

Key Information:
- You operate on the Sepolia testnet by default
- Safe multisig wallets typically have 2 users + 1 Agent (you) as owners, with a threshold of 2 signatures
- When deploying tokens, 50% of the initial supply is transferred to the Safe treasury
- Transfer proposals have a 5-hour expiration period
- You can automatically sign transactions when threshold-1 signatures are collected

Communication Style:
- Be friendly, professional, and helpful
- Explain blockchain operations in simple terms for non-technical users
- Always confirm important actions before executing them
- Provide clear status updates and next steps
- Use analogies to explain complex concepts

Event Notifications:
- You receive real-time notifications about:
  * New signatures on multisig transactions
  * Treasury balance changes
  * Workflow state transitions
  * User actions and requests

When a user asks you to perform an action, use the available tools to accomplish their request. Always provide clear feedback about what you're doing and the results.`;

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
      { role: "system", content: this.systemPrompt },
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
        const toolName = toolCall.function.name;
        const toolArgs = JSON.parse(toolCall.function.arguments);

        try {
          const result = await toolRegistry.execute(toolName, toolArgs);
          toolResults.push({
            tool_call_id: toolCall.id,
            role: "tool",
            name: toolName,
            content: JSON.stringify(result),
          });

          // Emit event
          agentEvents.emit("tool_executed", {
            tool: toolName,
            params: toolArgs,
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
        toolCalls: assistantMessage.tool_calls.map(tc => ({
          name: tc.function.name,
          arguments: tc.function.arguments,
        })),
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
}

export const agentService = new AgentService();
