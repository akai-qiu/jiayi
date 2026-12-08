# 证据协议 · Evidence Protocol

解决"AI 没有依据就瞎推导"——本 Skill 的第一优先级机制。

## 一、证据状态

| 状态 | 编号 | 含义 | 使用规则 |
|---|---|---|---|
| Confirmed | E1 | **已核对原文**的用户指令或权威文档条款 | 可作为事实，必须遵循 |
| Approved | E2 | 已批准的规范、历史决策、已授权记忆 | 必须遵循 |
| Derived | E3 | 有依据的推导 | 标注推导过程；**经用户确认后才可进入正式设计** |
| Unknown | E4 | 无资料或依据不足 | **不得当成事实使用** |
| Conflicted | E5 | 资料冲突 | 暂停相关决策，提交用户裁定 |

注意：证据状态按"业务事实 / 用户偏好 / 技术限制"分别记录，同一信息不同维度可能状态不同。

### 一·B 等级与来源必须分离（v2.1 修正）

**等级回答"能当多确定的事实用"，来源回答"东西从哪来"。两者是正交的，不能用一个字段表达。**

| 来源 | 单独存在时的等级上限 | 说明 |
|---|---|---|
| 用户直接指令（清晰、具体） | E1 | 模糊偏好只能 E3 |
| PRD / 数据字典 / 页面清单原文 | E1（已核对原文） | 转述他人"文档说"只能 E3 |
| 外部标准（WCAG/HIG/官方规格）原文 | E1 | 二手转述 E3 |
| 已批准决策（DEC） | E2 | — |
| AI 推导 | E3 | 未经确认不得升 E1 |
| 无来源 | E4 | — |

**常见错配**（均发生过）：把"用户档案推导出的偏好"记 E1 并执行（字体事件）；把"未核对原文的文档声称"记 E1；把 E3 推导直接当设计依据。

## 二、证据登记格式

```yaml
evidence_id: EVD-001
subject: 实时速度展示优先级
value: 最高
type: design_requirement        # business_fact | design_requirement | user_preference | tech_constraint
source: user_instruction        # user_instruction | product_doc | external_standard | approved_decision | derived | unknown
source_detail: 页面清单 V3.1 §2.1   # 具体出处，便于回查
status: confirmed               # confirmed | approved | derived | unknown | conflicted
scope: cycling_computer         # global | domain:<域> | project:<项目> | task
created_at: 2026-11-19
```

## 三、Unknown 的分级处理（不要一刀切停工）

- **影响业务正确性的关键项**（单位、指标含义、告警阈值、字段取舍）：暂停**相关**设计，列入待确认问题清单，交用户。不允许占位后当作已确认。
- **非关键项**（不影响布局的文案、次要配置）：可用**明确标记的占位**（如 `[待确认:单位]`），继续推进不受影响的部分，交付前必须清零或标明遗留。
- 每条 Unknown 必须出现在"待确认问题清单"中，由用户裁决，不允许 AI 自行补全后沉默通过。

## 四、设计决策追溯

关键设计决策（影响布局结构、信息层级、交互模式、Token 选型的决策）登记：

```yaml
decision_id: DEC-001
decision: 实时速度作为第一视觉焦点
rationale: 用户明确要求优先展示实时速度（EVD-001）
related_standard: 信息优先级规范
role: ui-specialist
status: approved                # proposed | approved | rejected
impact: cycling-dashboard 所有布局
```

- 决策必须关联证据编号；无证据支撑的决策状态只能是 proposed，待确认。
- 后续修改页面时先查决策记录，避免"忘记当初为什么这么设计"导致风格漂移或反复推翻。

## 五、冲突处理

指定 Skill 与项目规范冲突、资料之间冲突、业务约束与视觉诉求冲突时：

1. 不许单方面让一方覆盖另一方。
2. 生成冲突记录：冲突项 / 双方出处（证据编号）/ 影响范围 / 建议处理方式。
3. 提交用户裁定；裁定结果升级为 Approved 证据（E2）。

## 六、QA 联动

- QA 报告中每条业务准确性问题必须引用证据编号（如"功率单位与 EVD-015 不一致"）。
- 无对应证据的功能声明不得标记通过。
