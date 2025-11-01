
# DAOgent Agent 技术演进路线图

## 🎯 总体策略

```
当前项目 (单体DAOgent)
    ↓
ANP-X扩展验证 (3个月)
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

**当前架构问题**:
- ❌ 所有功能耦合在一个Agent
- ❌ 无法独立扩展
- ❌ 难以被其他Agent调用
- ❌ 无支付机制

---

### **Phase 1: ANP-X基础实现** (Week 1-4)

**目标**: 在当前项目中实现钱包扩展，验证可行性

#### Week 1: 钱包扩展
- [ ] 创建 `server/lib/anp-x/wallet-extension.ts`
- [ ] 扩展 `ANPAgentDescription` schema
- [ ] 实现 `wallet.getAddress` RPC方法
- [ ] 实现 `wallet.signMessage` RPC方法
- [ ] 添加钱包信息到Agent描述文档

**交付物**:
```typescript
// server/lib/anp-x/wallet-extension.ts
export class WalletExtension {
  async getAddress(): Promise<string>;
  async signMessage(message: string): Promise<string>;
  async sendTransaction(to: string, value: string): Promise<string>;
}
```

#### Week 2: 能力协商机制
- [ ] 实现 `getCapabilities` RPC方法
- [ ] 添加 `anp-x` 版本标识
- [ ] 创建扩展注册表
- [ ] 支持降级到标准ANP

**交付物**:
```json
{
  "capabilities": {
    "anp": "1.0",
    "anp-x": "0.1.0",
    "extensions": ["wallet"]
  }
}
```

#### Week 3-4: x402支付原型
- [ ] 定义支付请求格式
- [ ] 实现支付验证逻辑
- [ ] 创建支付流程demo
- [ ] 测试Agent间支付

**交付物**: 完整的支付流程demo（两个Agent互相调用并支付）

---

### **Phase 2: 多Agent架构迁移** (Week 5-16)

**目标**: 将单体Agent拆分为5个独立Agent

#### Week 5-6: Agent Factory基础
- [ ] 创建 `server/agents/base-agent.ts`
- [ ] 实现Agent注册机制
- [ ] 创建Agent间RPC通信层
- [ ] 设计Agent发现协议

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

#### Week 7-10: 核心Agent实现
每个Agent独立开发：

**Week 7**: DAO管理Agent
- [ ] 私钥管理
- [ ] DAO初始化流程
- [ ] 调用其他Agent

**Week 8**: 财务管理Agent
- [ ] 转账功能
- [ ] 余额查询
- [ ] 签名生成

**Week 9**: Safe管理Agent
- [ ] Safe部署
- [ ] 信息查询
- [ ] owner管理

**Week 10**: 多签服务 + 查询Agent
- [ ] 签名链接生成
- [ ] QR码服务
- [ ] 链上数据查询

#### Week 11-12: Agent间通信测试
- [ ] 5个Agent联调
- [ ] 完整DAO初始化流程测试
- [ ] 支付流程集成
- [ ] 性能优化

#### Week 13-16: 用户界面适配
- [ ] 更新前端调用逻辑
- [ ] Agent选择器UI
- [ ] 支付确认界面
- [ ] 错误处理优化

---

### **Phase 3: ANS域名系统** (Week 17-20)

**目标**: 实现链上Agent域名解析

#### Week 17-18: 智能合约开发
- [ ] `ANP3NameService.sol` 合约
- [ ] 域名注册逻辑
- [ ] 解析逻辑
- [ ] 测试网部署

#### Week 19-20: 集成到Agent
- [ ] 修改DID格式支持ANS
- [ ] Agent自动注册域名
- [ ] RPC调用支持域名
- [ ] 前端域名显示

**交付物**: `treasury.daogent.base` 可以解析到具体Agent

---

### **Phase 4: 链上记账** (Week 21-24)

**目标**: 所有Agent活动记录在链上

#### Week 21-22: ActivityLog合约
- [ ] `AgentActivityLog.sol` 合约
- [ ] Event定义
- [ ] 查询接口
- [ ] 部署到Base

#### Week 23-24: Agent集成
- [ ] 每次RPC调用自动记账
- [ ] 活动查询API
- [ ] 前端活动展示
- [ ] 成本分析工具

---

### **Phase 5: ANP3协议设计** (Month 7-9)

**目标**: 完成ANP3完整规范

#### Month 7: 协议规范文档
- [ ] ANP3白皮书
- [ ] DID 3.0规范
- [ ] 原生支付层设计
- [ ] 跨链通信方案

#### Month 8: 核心合约开发
- [ ] `AgentRegistry.sol`
- [ ] `ANP3NameService.sol`
- [ ] `ANP3Payment.sol`
- [ ] `ANP3Token.sol`

#### Month 9: 安全审计
- [ ] 选择审计公司
- [ ] 修复安全问题
- [ ] 公开审计报告
- [ ] 主网部署准备

---

### **Phase 6: ANP3主网发布** (Month 10-12)

#### Month 10: 测试网验证
- [ ] 部署到Base Sepolia
- [ ] 迁移现有5个Agent
- [ ] 社区测试
- [ ] Bug修复

#### Month 11: 主网部署
- [ ] Base主网部署合约
- [ ] Agent迁移
- [ ] $ANP3代币发行
- [ ] 质押机制启动

#### Month 12: 生态启动
- [ ] SDK发布
- [ ] 文档完善
- [ ] 第三方Agent接入
- [ ] 激励计划启动

---

## 📊 里程碑检查点

### Checkpoint 1: ANP-X验证 (Month 3)
**必须达成**:
- ✅ 钱包扩展正常工作
- ✅ x402支付流程跑通
- ✅ 至少2个Agent完成互相调用

**决策点**: 是否继续投入ANP3开发？

---

### Checkpoint 2: 多Agent上线 (Month 6)
**必须达成**:
- ✅ 5个Agent独立运行
- ✅ Agent Factory稳定
- ✅ ANS域名系统可用
- ✅ 链上记账正常

**决策点**: 是否开始ANP3协议开发？

---

### Checkpoint 3: ANP3测试网 (Month 10)
**必须达成**:
- ✅ 所有核心合约部署
- ✅ 安全审计通过
- ✅ 至少10个外部Agent接入测试

**决策点**: 是否发布主网？

---

## 🎯 当前行动 (本周)

### 立即执行的3个任务:

1. **今天**: 
   - ✅ 创建ANP-X规范文档
   - ✅ 创建ANP3愿景文档
   - ✅ 创建开发路线图

2. **本周剩余时间**:
   - [ ] 实现 `WalletExtension` 类
   - [ ] 扩展 `anp-protocol.ts` 支持能力协商
   - [ ] 添加单元测试

3. **下周**:
   - [ ] 实现x402支付原型
   - [ ] 创建支付测试demo
   - [ ] 记录开发过程中的问题

---

## 🤔 风险管理

### 技术风险
- **风险**: ANP-X扩展与标准ANP不兼容
- **缓解**: 每个扩展都保留降级方案

### 时间风险
- **风险**: 多Agent重构时间超预期
- **缓解**: 采用渐进式迁移，保持现有功能可用

### 经济风险
- **风险**: $ANP3代币模型设计不合理
- **缓解**: 咨询Token经济学专家，多轮社区讨论

---

## 📞 联系与反馈

**项目维护者**: DAOgent Team  
**文档更新**: 每月同步路线图进度  
**社区讨论**: [待定]

---

## 📝 变更追踪

### 如何记录变更？

**每次重要改动后，必须更新以下文档**:

1. **[protocol-change-log.md](./protocol-change-log.md)**
   - 记录功能变更
   - 说明改动原因
   - 标注影响范围
   - 提供迁移指南

2. **本文档 (development-roadmap.md)**
   - 更新里程碑状态
   - 调整时间预估
   - 记录遇到的问题
   - 更新风险评估

3. **[anp-x-specification.md](./anp-x-specification.md)** 或 **[anp3-vision.md](./anp3-vision.md)**
   - 更新技术规范
   - 修改接口定义
   - 补充示例代码

### 变更记录模板

每次改动时，在 `protocol-change-log.md` 中添加：

```markdown
## [版本号] - YYYY-MM-DD

### 🎉 新增功能
- **功能名称**
  - 原因: 为什么需要这个功能？
  - 影响: 对现有 Agent 的影响
  - 文档: 链接到详细文档

### 🔧 改进
- **改动内容**
  - 向后兼容: 是/否
  - 迁移: 如何迁移

### 📝 设计决策
- **决策内容**
  - 考虑的方案: A vs B
  - 选择理由: 为什么选 A
  - 讨论链接: GitHub Issue #XX
```

---

## 🗓️ 文档维护计划

### 每周 (每周五)
- [ ] 更新本周进度到 Roadmap
- [ ] 记录遇到的技术问题
- [ ] 更新时间预估

### 每个里程碑完成后
- [ ] 总结经验教训
- [ ] 更新下一阶段计划
- [ ] 发布进度报告

### 每个版本发布前
- [ ] 完整审查所有文档
- [ ] 确保 Changelog 完整
- [ ] 更新版本兼容性矩阵
- [ ] 生成发布说明

---

## 📊 进度追踪

### 当前状态 (2025-01-01)

| 阶段 | 状态 | 完成度 | 预计完成 |
|------|------|--------|---------|
| Phase 0 | ✅ 完成 | 100% | 已完成 |
| Phase 1 | 🟡 进行中 | 5% | 2025-02-01 |
| Phase 2 | ⚪ 未开始 | 0% | 2025-05-01 |
| Phase 3 | ⚪ 未开始 | 0% | 2025-06-01 |
| Phase 4 | ⚪ 未开始 | 0% | 2025-07-01 |
| Phase 5 | ⚪ 未开始 | 0% | 2025-10-01 |
| Phase 6 | ⚪ 未开始 | 0% | 2026-01-01 |

### 本周完成的工作 (示例)
- ✅ 创建 ANP-X 规范文档
- ✅ 创建 ANP3 愿景文档
- ✅ 创建开发路线图
- ✅ 创建协议变更日志
- 🟡 实现 WalletExtension 类 (进行中)

### 下周计划
- [ ] 完成钱包扩展基础实现
- [ ] 添加单元测试
- [ ] 测试 Agent 描述扩展

---

## 🔍 问题追踪

### 已知问题
1. **问题**: ANP-X 与标准 ANP 的完全兼容性未验证
   - **影响**: 可能导致与其他 ANP Agent 通信失败
   - **计划**: Week 2 完成兼容性测试
   - **优先级**: 🔴 高

2. **问题**: x402 支付流程需要二次确认，用户体验不佳
   - **影响**: Agent 调用延迟增加
   - **计划**: ANP3 阶段解决
   - **优先级**: 🟡 中

### 技术债务
1. **债务**: 当前所有功能耦合在单体 Agent
   - **影响**: 难以维护和扩展
   - **偿还计划**: Phase 2 重构
   - **估算时间**: 12 周

2. **债务**: 缺少完整的单元测试覆盖
   - **影响**: 难以保证代码质量
   - **偿还计划**: 每个新功能必须包含测试
   - **目标覆盖率**: >80%

---

## 📞 团队沟通

### 每周同步会议
- **时间**: 每周一 10:00
- **议程**:
  1. 上周进度回顾
  2. 本周计划
  3. 阻塞问题讨论
  4. 文档更新确认

### 异步沟通
- **日常问题**: GitHub Discussions
- **紧急问题**: Discord
- **技术决策**: RFC 提案

---

**最后更新**: 2025-01-01  
**文档维护者**: DAOgent Core Team  
**下次评审**: Phase 1 完成后 (预计 2025-02-01)
