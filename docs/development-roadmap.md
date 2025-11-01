
# DAOgent Agent 技术演进路线图

## 🎯 总体策略

```
当前项目 (单体DAOgent) ✅
    ↓
ANP-3x扩展验证 (3个月)
    ↓
多Agent架构重构 (3个月)
    ↓
ANP3协议开发 (6个月)
    ↓
生态系统建设 (持续)
```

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

**当前架构问题**:
- ⚠️ 所有功能耦合在一个Agent
- ⚠️ 无法独立扩展
- ⚠️ 难以被其他Agent调用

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

#### Week 5-6: 测试与文档
- [ ] 编写ANP-3x集成测试
- [ ] 更新API文档
- [ ] 创建使用示例
- [ ] 验证向后兼容性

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

### **Phase 4: 多Agent架构迁移** (Week 17-28)

**目标**: 将单体Agent拆分为5个独立Agent

#### Week 17-20: Agent Factory基础
- [ ] 创建 `server/agents/base-agent.ts`
- [ ] 实现Agent注册机制
- [ ] 创建Agent间RPC通信层
- [ ] 设计Agent发现协议
- [ ] 添加Agent间通信测试框架

**新项目结构**:
```
server/
  agents/
    base-agent.ts          # 基类
    dao-manager-agent.ts   # DAO管理
    treasury-agent.ts      # 财务管理
    multisig-agent.ts      # 多签服务
    safe-manager-agent.ts  # Safe管理
    query-agent.ts         # 查询服务
    agent-factory.ts       # Agent工厂
```

#### Week 21-26: 核心Agent实现
每个Agent独立开发（每个1.5周）：

**Week 21-22**: DAO管理Agent
- [ ] 私钥管理
- [ ] DAO初始化流程
- [ ] 调用其他Agent
- [ ] 单元测试

**Week 23-24**: 财务管理Agent
- [ ] 转账功能
- [ ] 余额查询
- [ ] 签名生成
- [ ] 单元测试

**Week 25-26**: Safe管理 + 多签 + 查询Agent
- [ ] Safe部署和管理
- [ ] 签名链接生成
- [ ] 链上数据查询
- [ ] 集成测试

#### Week 27-28: 集成测试与优化
- [ ] 5个Agent联调
- [ ] 完整DAO初始化流程测试
- [ ] ANP-3x支付流程集成
- [ ] 性能优化
- [ ] 用户界面适配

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

### Checkpoint 1: ANP-3x基础验证 (Week 6)
**必须达成**:
- ✅ 钱包扩展正常工作
- ✅ 能力协商机制完整
- ⏳ 测试覆盖率>80%

**决策点**: 是否继续投入ANS开发？

---

### Checkpoint 2: Web3扩展完成 (Week 16)
**必须达成**:
- ⏳ ANS域名系统可用
- ⏳ 链上记账正常
- ⏳ Gas成本可接受

**决策点**: 是否开始多Agent重构？

---

### Checkpoint 3: 多Agent上线 (Week 28)
**必须达成**:
- ⏳ 5个Agent独立运行
- ⏳ Agent Factory稳定
- ⏳ 性能无明显下降

**决策点**: 是否开始ANP3协议开发？

---

## 🎯 当前行动 (本周)

### 已完成 ✅:
1. **今天**: 
   - ✅ 创建ANP-3x规范文档
   - ✅ 创建ANP3愿景文档
   - ✅ 创建开发路线图
   - ✅ 实现基础钱包扩展
   - ✅ 实现能力协商机制

### 下一步 (Week 2-3):
1. **测试**:
   - [ ] 编写钱包扩展单元测试
   - [ ] 验证RPC方法正确性
   - [ ] 测试向后兼容性
   
2. **文档**:
   - [ ] 更新replit.md
   - [ ] 编写API使用示例
   - [ ] 创建开发者指南

3. **优化**:
   - [ ] 性能测试
   - [ ] 错误处理完善
   - [ ] 日志优化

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
