
# DAOgent Agent 技术演进路线图

## 🎯 总体策略

```
当前项目 (单体DAOgent) ✅
    ↓
ANP-3x扩展验证 (已完成基础)
    ↓
DAOgentFactory实现 (P0 - 立即进行) ← 当前重点
    ↓
ANP-3x完整实现 (ANS + ActivityLog + Economic)
    ↓
工具→Agent改造
    ↓
ANP3协议开发 (6个月后)
    ↓
生态系统建设 (持续)
```

**关键变更** (2025-11-01):
- **提前DAOgentFactory**：从Phase 4(Week 17-28)提前到P0优先级
- **MarsDAO驱动**：以真实DAO需求驱动开发
- **架构优先**：先解决"一个DAO一个Agent"问题

---

## 📅 详细时间线

### **Phase 0: 当前状态** ✅

**已完成**:
- ✅ 单体DAOgent Agent
- ✅ 基础ANP 1.0集成
- ✅ Safe多签管理
- ✅ Token部署
- ✅ 财务管理功能
- ✅ ANP-3x钱包扩展基础实现
- ✅ ANP-3x能力协商机制
- ✅ RPC方法：`getCapabilities`, `wallet.getAddress`, `wallet.signMessage`

**当前架构问题** (需要立即解决):
- ⚠️ **一个主Agent服务所有DAO** - 无法隔离
- ⚠️ **所有DAO共享一个钱包** - 安全隐患
- ⚠️ **无法独立扩展** - 难以被其他Agent调用
- ⚠️ **MarsDAO无法获得专属Agent** - 影响用户体验

---

### **Phase 1: ANP-3x基础实现** (Week 1-6)

**目标**: 在当前项目中实现钱包扩展，验证可行性

#### Week 1-2: 钱包扩展 ✅ 已完成
- [x] 创建 `server/lib/anp-3x/wallet-extension.ts`
- [x] 扩展 `ANPAgentDescription` schema
- [x] 实现 `wallet.getAddress` RPC方法
- [x] 实现 `wallet.signMessage` RPC方法
- [x] 添加钱包信息到Agent描述文档

**交付物**:
```typescript
// server/lib/anp-3x/wallet-extension.ts ✅
export class WalletExtension {
  async getAddress(): Promise<string>;
  async signMessage(message: string): Promise<string>;
  async sendTransaction(to: string, value: string): Promise<string>;
}
```

#### Week 3-4: 能力协商机制 ✅ 已完成
- [x] 实现 `getCapabilities` RPC方法
- [x] 添加 `anp-3x` 版本标识
- [x] 创建扩展注册表
- [x] 支持降级到标准ANP

**交付物**:
```json
{
  "capabilities": {
    "anp": "1.0",
    "anp-3x": "0.1.0",
    "extensions": ["anp-3x:wallet"]
  }
}
```

#### Week 5-6: 测试与文档 ⏳ 进行中
- [x] 更新核心文档（anp-3x-specification.md, anp3-vision.md, replit.md）
- [x] 添加Economic Layer扩展到规范
- [ ] 编写ANP-3x集成测试
- [ ] 创建使用示例
- [ ] 验证向后兼容性

---

### **Phase 1.5: Agent Network实现** (P0 - 立即开始) 🔥

**目标**: 将单体Agent拆分为多个专业Agent，实现Agent Network架构

**为什么现在做？**
- MarsDAO需要专业Agent来提供最佳管理能力
- 这是架构基础，所有后续功能依赖它
- 当前单体架构无法满足Agent Network需求
- 专业Agent可以被第三方调用，实现生态化

#### 第1步: ANP3xAgent基类 ✅ 已完成
- [x] 创建 `server/agents/anp3x-agent.ts`
- [x] 集成ANP-3x钱包能力
- [x] 实现统一RPC接口
- [x] 生成独立DID和钱包

#### 第2步: DAOgent实现 ✅ 已完成
- [x] 创建 `server/agents/daogent.ts`
- [x] 迁移现有主Agent逻辑
- [x] 保持现有功能完整性
- [x] 添加Agent间调用能力

#### 第3步: Agent路由系统 (1小时)
- [ ] 实现多Agent路由：`/rpc/coordinator`, `/rpc/treasury` 等
- [ ] 每个Agent独立Agent描述文档：`/ad.json?agentType=treasury`
- [ ] 统一错误处理和日志

#### 第4步: TreasuryAgent骨架 (0.5小时)
- [ ] 创建 `server/agents/treasury-agent.ts`
- [ ] 实现基础RPC接口骨架
- [ ] 暂时转发到Coordinator（未来迁移功能）

#### 第5步: SafeAgent骨架 (0.5小时)
- [ ] 创建 `server/agents/safe-agent.ts`
- [ ] 实现基础RPC接口骨架
- [ ] 暂时转发到Coordinator（未来迁移功能）

#### 第6步: 前端适配 (0.5小时)
- [ ] 更新聊天界面：调用Coordinator Agent
- [ ] 显示多Agent状态（未来）

#### 第7步: 端到端测试 (0.5小时)
- [ ] 验证现有DAO初始化流程正常
- [ ] 测试多Agent RPC路由
- [ ] 确保所有功能不受影响

**交付物**:
- ✅ ANP3xAgent框架稳定
- ✅ DAOgent (MarsDAO实例) 运行正常
- ⏳ TreasuryAgent/SafeAgent骨架待创建
- ⏳ Agent路由系统待实现
- ✅ 为未来Agent独立部署打好基础

---

### **Phase 2: ANS域名系统** (Week 7-12)

**目标**: 实现链上Agent域名解析

#### Week 7-9: 智能合约开发
- [ ] `ANP3NameService.sol` 合约设计
- [ ] 域名注册逻辑
- [ ] 解析逻辑
- [ ] 测试网部署 (Base Sepolia)

#### Week 10-12: 集成到Agent
- [ ] 修改DID格式支持ANS
- [ ] Agent自动注册域名
- [ ] RPC调用支持域名
- [ ] 前端域名显示

**交付物**: `treasury.daogent.base` 可以解析到具体Agent

---

### **Phase 3: 链上记账** (Week 13-16)

**目标**: 所有Agent活动记录在链上

#### Week 13-14: ActivityLog合约
- [ ] `AgentActivityLog.sol` 合约
- [ ] Event定义 (使用bytes32优化Gas)
- [ ] 查询接口
- [ ] 部署到Base Sepolia

#### Week 15-16: Agent集成
- [ ] 每次RPC调用自动记账
- [ ] 活动查询API
- [ ] 前端活动展示
- [ ] Gas成本分析

---

### **Phase 4: 工具→专业Agent改造** (Month 4-6)

**目标**: 将现有工具改造为独立的专业Agent

**前提条件**: 
- ✅ DAOgentFactory已实现
- ✅ BaseAgent框架稳定
- ✅ Agent间RPC通信正常

#### Month 4: Safe管理Agent
- [ ] 从现有Safe工具提取逻辑
- [ ] 继承BaseAgent基类
- [ ] 实现RPC接口：`safe.create`, `safe.addOwner`, `safe.getInfo`
- [ ] 集成到DAOgent调用链

#### Month 5: Treasury Agent
- [ ] 从现有财务工具提取逻辑
- [ ] 实现RPC接口：`treasury.transfer`, `treasury.getBalance`
- [ ] 添加财务分析功能
- [ ] 支持多种资产管理

#### Month 6: 集成测试与优化
- [ ] 多Agent协作测试
- [ ] 性能优化
- [ ] 用户体验完善

**新项目结构**:
```
server/
  agents/
    anp3x-agent.ts         # ANP3xAgent基类（包含ANP-3x能力）
    daogent.ts             # DAOgent（DAO编排Agent）
    treasury-agent.ts      # 财务管理专业Agent（待实现）
    safe-agent.ts          # Safe管理专业Agent（待实现）
    governance-agent.ts    # 治理Agent（待实现）
```

---

### **Phase 5: ANP3协议设计** (Month 8-10)

**目标**: 完成ANP3完整规范

#### Month 8: 协议规范文档
- [ ] ANP3白皮书
- [ ] DID 3.0规范
- [ ] 原生支付层设计
- [ ] 跨链通信方案

#### Month 9: 核心合约开发
- [ ] `AgentRegistry.sol`
- [ ] `ANP3NameService.sol` (增强版)
- [ ] `ANP3Payment.sol`
- [ ] Token经济模型设计

#### Month 10: 测试与文档
- [ ] 测试网验证
- [ ] SDK开发
- [ ] 文档完善
- [ ] 社区反馈

---

## 📊 里程碑检查点

### Checkpoint 1: ANP-3x基础验证 ✅ 已通过
**必须达成**:
- ✅ 钱包扩展正常工作
- ✅ 能力协商机制完整
- ⏳ 测试覆盖率>80% (待完成)

**决策**: 优先实现DAOgentFactory，暂缓ANS开发

---

### Checkpoint 1.5: DAOgentFactory上线 (立即目标) 🎯
**必须达成**:
- ⏳ 每个DAO有独立Agent实例
- ⏳ Agent钱包独立管理
- ⏳ RPC路由系统正常
- ⏳ MarsDAO专属Agent可用

**决策点**: DAOgentFactory稳定后，继续ANS或Economic Layer？

---

### Checkpoint 2: Web3扩展完成 (Month 3-4)
**必须达成**:
- ⏳ ANS域名系统可用
- ⏳ 链上记账正常
- ⏳ Economic Layer基础实现
- ⏳ Gas成本可接受

**决策点**: 是否开始工具→Agent改造？

---

### Checkpoint 3: 专业Agent上线 (Month 6)
**必须达成**:
- ⏳ Safe Agent、Treasury Agent独立运行
- ⏳ Agent Factory稳定
- ⏳ 性能无明显下降

**决策点**: 是否开始ANP3协议开发？

---

## 🎯 当前行动 (本周)

### 已完成 ✅:
1. **2025-11-01**: 
   - ✅ 创建ANP-3x规范文档（添加Economic Layer）
   - ✅ 创建ANP3愿景文档
   - ✅ 创建开发路线图
   - ✅ 实现基础钱包扩展
   - ✅ 实现能力协商机制
   - ✅ 更新核心文档（replit.md, anp-3x-specification.md, development-roadmap.md）
   - ✅ 明确架构分层和MarsDAO驱动策略

### 立即行动 (今天):
1. **DAOgentFactory实现** (P0优先级):
   - [ ] 扩展DAO schema（agentWalletPrivateKey, agentDID）
   - [ ] 创建BaseAgent类
   - [ ] 实现DAOgentFactory
   - [ ] 修改DAO创建流程
   - [ ] 实现Agent路由系统
   - [ ] 前端适配
   - [ ] 端到端测试

**预计完成时间**: 4-5小时
**关键目标**: MarsDAO获得专属Agent实例

---

## 🤔 风险管理

### 技术风险
- **风险**: ANP-3x扩展与标准ANP不兼容
- **缓解**: 每个扩展都保留降级方案 ✅

### 时间风险
- **风险**: 多Agent重构时间超预期
- **缓解**: 采用渐进式迁移，保持现有功能可用

### 资源风险
- **风险**: Gas费用过高影响用户体验
- **缓解**: 优化合约，使用batch操作，考虑Layer2

---

## 📞 联系与反馈

**项目维护者**: DAOgent Team  
**文档更新**: 每月同步路线图进度  
**社区讨论**: [待定]

---

**最后更新**: 2025-01-01  
**下次评审**: Phase 1完成后 (Week 6)
