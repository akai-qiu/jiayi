# 角色注册表（已迁移 · v2.1.0）

本文件自 v2.1.0 起**不再维护角色内容**，仅作为旧引用入口保留。

> 旧文本「派发任何角色前，必须读取对应角色卡全文并写入子代理 prompt」已废止——角色不再通过子代理派发。

## 新位置

- **角色运行协议（必读）**：[roles/00-role-protocol.md](roles/00-role-protocol.md)
- **9 个角色卡**：
  - [roles/product-analyst.md](roles/product-analyst.md) 产品分析师
  - [roles/ux-architect.md](roles/ux-architect.md) UX 与信息架构专家
  - [roles/interaction-designer.md](roles/interaction-designer.md) 交互设计师
  - [roles/ui-visual-designer.md](roles/ui-visual-designer.md) UI 视觉设计师
  - [roles/design-system.md](roles/design-system.md) 设计系统专家
  - [roles/platform-adapter.md](roles/platform-adapter.md) 平台适配专家
  - [roles/data-viz.md](roles/data-viz.md) 数据可视化设计师
  - [roles/design-engineer.md](roles/design-engineer.md) 设计工程师
  - [roles/quality-reviewer.md](roles/quality-reviewer.md) 质量审查专家

## 已废止的字段

- `agent_id`：角色不再绑定子代理实例。
- 「独立子代理」「派单台账 dispatch-log」：角色是同一 Agent 内的思维分工，不是进程分工。
- 「实际执行者实例标识」：角色是否真实参与，由**角色工作记录**（读了什么、判断了什么、冲突如何解决）证明，不由实例 ID 证明。
