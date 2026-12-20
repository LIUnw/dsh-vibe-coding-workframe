# debug-workflow

已交付程序的缺陷处理技能：**接单 → 复现 → 定位 → 修复 → 补丁**。

- 独立可用：不安装 ai-dev-workflow 也能从 bug 报告走到修复或补丁。
- 交接可选：如果目标仓库有 `.dsh/program.md`，自动沿用；要发 minor/major 或改需求时交回 ai-dev-workflow。
- 适用于无远端仓库、本地交付的便携程序。

> 当前是 v0.1 骨架：流程、门、规则、产物已定；`references/` 是要点版，审阅后再补细节与流程图。

## 流程

```
D0 接单与分诊 → D1 复现 → D2 定位（根因 + RED 测试）→ D3 修复与回归 → D4 交付 / 补丁
```

- 诊断门（内部）：没有根因和失败测试，不进 D3。
- D4-P（用户门）：修复后默认准备补丁并过此门；只有你明确说“不用发版”才只交修复记录。

## 安装

推荐通过本仓库的 DSH 插件包安装；插件已直接注册此技能，无需再复制到 `~/.dsh/skills`。
以下步骤仅在希望单独复制技能时使用，请在仓库根目录执行：

```powershell
$dst = "$env:USERPROFILE\.dsh\skills\debug-workflow"
if (Test-Path $dst) { Remove-Item -Recurse -Force $dst }
Copy-Item -Recurse ".\skills\debug-workflow" $dst
```

安装后在会话里点名 `debug-workflow`，或直接说“有 bug / 打个补丁”触发。

## 快速开始（示例）

```text
用户：便签程序在搜索中文时一条都不显示，英文正常，版本 1.2.0。

编排者：
1. 建 .dsh/bugs/BUG-20261210-01.md（现象、版本、复现步骤、数据样本）
2. 派复现子智能体：稳定复现，最小步骤，保存日志
3. 派诊断子智能体：定位到搜索比较逻辑，写失败测试
4. 派修复子智能体：最小修复，回归测试，提交
5. 默认出补丁：v1.2.1 + CHANGELOG + 升级/回滚验证 + 你过 D4-P
```

状态行示例：

```text
阶段：D2 定位 | 智能体：诊断 | 产物：BUG-20261210-01 + 失败测试 | 下一步：进入修复 | 需要你：否
```

## 触发

| 用户说 | 入口 |
|---|---|
| “有 bug / 报错 / 崩溃 / 数据不对” | D0 |
| “按这个反馈修一下” | D0 |
| “只定位，先别改” | D0 → D2 停 |
| “打个补丁 / 发修复版” | D4（先确认修复已提交） |
| “加个功能 / 改需求” | 不是本技能 |
| “帮我看看这段代码” | 普通对话，不建流程 |

## 目录

```text
debug-workflow/
├── SKILL.md
├── README.md
├── references/
│   ├── intake.md       D0 接单与分诊
│   ├── reproduce.md    D1 复现
│   ├── diagnose.md     D2 定位
│   ├── fix.md          D3 修复与回归
│   └── release.md      D4 补丁发布
└── templates/
    ├── bug.md
    ├── debug-state.md
    └── release-checklist.md
```

## 与 ai-dev-workflow 的关系

| 场景 | 由谁处理 |
|---|---|
| 已有程序的缺陷 | debug-workflow |
| 新功能、需求变更 | ai-dev-workflow（变更单 R-ID） |
| 只修 bug 的 patch | debug-workflow 的 D4 |
| minor / major、复杂迁移 | 交回 ai-dev-workflow 的 7b/G4 |
| 根因是 PRD 没定义 | 转变更单，交回 ai-dev-workflow |

debug-workflow 不 `require` ai-dev-workflow 的文件；`program.md` 不存在时用内置默认（程序名、版本、数据位置）。

## 边界

- 不接“没有目标程序”的泛泛代码问答。
- 不在修 bug 时夹带功能或重构。
- 不静默改需求。
- 不 push、不依赖 CI、不接远端流程。
