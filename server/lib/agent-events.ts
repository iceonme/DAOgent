
import { EventEmitter } from "events";

// Agent事件类型定义
export interface AgentEventData {
  daoId: string;
  event: {
    type: string;
    title: string;
    description?: string;
    data?: any;
  };
}

export interface ToolExecutedData {
  toolName: string;
  params: any;
  result: any;
  daoId?: string;
}

export interface TransactionCreatedData {
  daoId: string;
  transactionId: string;
  to: string;
  value: string;
}

// 创建全局事件发射器
class AgentEvents extends EventEmitter {
  constructor() {
    super();
  }

  // 类型安全的事件发射方法
  emitToolExecuted(data: ToolExecutedData) {
    this.emit("tool_executed", data);
  }

  emitTransactionCreated(data: TransactionCreatedData) {
    this.emit("transaction_created", data);
  }

  emitSystemNotification(data: AgentEventData) {
    this.emit("system_notification", data);
  }
}

export const agentEvents = new AgentEvents();
