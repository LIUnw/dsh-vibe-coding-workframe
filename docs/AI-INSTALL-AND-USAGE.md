# vibe-coding-workframe-安装与使用指南（给 AI 助手）

> **读者**：在 DeepSeek Harness（DSH）里拿到 `vibe-coding-workframe-1.3.1.tgz` 与本文件的 AI 助手。
> **目标**：用 DSH 的 `plugin_manager` 安装插件、验证两个技能真的可用，并按用户请求正确加载与执行技能。
> 本文档只说“怎么做”；技能内容本身以加载到的 `SKILL.md` 为准。

## 1. 你拿到了什么

| 文件 / 能力 | 说明 |
|---|---|
| `dist/vibe-coding-workframe-1.3.1.tgz` | 插件安装包（`npm pack` 产物）。一个 Host-only 的 DSH 组合包，含 `ai-dev-workflow` 与 `debug-workflow` 两个技能及全部资源。无依赖、无安装脚本、无构建步骤 |
| `docs/AI-INSTALL-AND-USAGE.md`（本文件，包内同一份） | 安装、验证、使用、升级、排查的操作步骤 |
| `SHA256SUMS.txt`（若与 tgz 同目录） | tgz 的 SHA-256，可用来核对安装包没传坏 |

**安装后的效果**：技能列表里多出两个技能 `ai-dev-workflow`、`debug-workflow`（来源为插件）；不需要、也不应该把它们解压到 `~/.dsh/skills`。
**不做什么**：不改用户工作区里已有的程序与文档；不自动删除 `~/.dsh/skills` 下的旧独立技能副本。

## 2. 安装前检查

1. **找到安装包**：从 [dsh-vibe-coding-workframe](https://github.com/LIUnw/dsh-vibe-coding-workframe) 克隆或下载解压后，安装包位于 `dist/vibe-coding-workframe-1.3.1.tgz`。用文件工具确认存在，并记下它的**绝对路径**。
   PowerShell 示例：`Get-Item .\dist\vibe-coding-workframe-1.3.1.tgz`。
   如有 `SHA256SUMS.txt`：`Get-FileHash .\dist\vibe-coding-workframe-1.3.1.tgz -Algorithm SHA256` 与记录比对，不一致就停下来告诉用户。
2. **确认工具与权限**：需要 `plugin_manager` 工具（要求完整权限；低权限时会询问审批，审批不可用则如实报告，**不要绕过**，也不要改用 shell 手写 profile 文件）。
3. **看看是否已安装**：调用 `plugin_manager({ action: "list_bundles", limit: 100 })`，在返回的 `entries` 中按 `name` 查找 `vibe-coding-workframe`（0.4.0-rc.1 的列表动作不接受 `target` 过滤；默认只返回 25 条，超过 100 条时用 `offset` 翻页）。
   - 若同版本已 installed 且 enabled：跳到第 4 节验证（`install_bundle` 对已安装的 spec 会返回 `already-installed`，不会重载）。
   - 若已装旧版本：先按第 7 节升级。
4. 本包声明 `engines.dsh: "^0.4.0-rc.1"`，适配 DSH `0.4.0-rc.1`（0.4.x）桌面 profile；不兼容的 DSH 版本会被 `plugin_manager` 拒绝安装或激活。宿主还需提供 `ctx.skills`（`@deepseek-ai/dsh-skill`）。

## 3. 安装（只走 plugin_manager）

调用一次：

```
plugin_manager({
  action: "install_bundle",
  target: "<安装包的绝对路径，例如 D:\path\to\dist\vibe-coding-workframe-1.3.1.tgz>",
  enabled: true
})
```

然后**读返回值**，按结果走：

| 返回 | 含义与下一步 |
|---|---|
| `application: "applied"`（无错误） | 已生效。进入第 4 节验证 |
| `application: "restart-required"` 或 `no-hmr` | 尚未生效：请用户重启 DSH，重启后新开会话再验证 |
| `already-installed` | 已经是这个包：直接验证；需要换版本先按第 7 节移除旧版 |
| 其它错误 / `failed` | 把**错误原文**保留并报告给用户；不要尝试手改 profile 的 `package.json`、`cordis.patch.yml` 或 `cordis.yml` 来“修好”它 |
| `pendingBuilds` 非空 | 本包没有任何安装脚本，出现它属异常：不要批准，报告用户 |

**禁止的做法**（做错会破坏 profile 或让技能与插件脱节）：
- ❌ 把 tgz 解压到 `~/.dsh/skills/` 或任何用户技能目录当“安装”；
- ❌ 用 shell 在 `%DSH_PROFILE_DIR%` 里跑 pnpm，或手写/编辑该目录的 `package.json`、`cordis.patch.yml`、`pnpm-workspace.yaml`；
- ❌ 为了装它去改 agent preset 或临时加工具；
- ❌ 安装后修改 profile 的 `node_modules` 里插件副本——升级会被覆盖，改源包重新打包才对。

## 4. 安装后必须验证（不要跳过）

1. **等技能目录刷新**：插件应用后系统会推送新的技能目录（catalog）。如果目录里还没出现两个技能，请用户重启 DSH 并新开会话，再看一次。
2. **加载两个技能**：用 `skill` 工具分别加载 `ai-dev-workflow` 和 `debug-workflow`。
   - 成功：能读到各自的正文（`ai-dev-workflow` 以“AI 开发完整工作流”开头并含“硬规则”等章节；`debug-workflow` 以“调试工作流”开头并含 D0–D4）。
   - 失败（`SKILL_NOT_FOUND` 等）：回到第 3 节看安装返回与应用状态（`list_bundles`），不要假称已装好。
3. **验证资源可读**：加载结果会给出资源基目录（插件包内的 `skills/<技能名>/`）。按相对路径读取一个资源确认：
   - `ai-dev-workflow`：读 `references/handoff.md` 或 `使用指南.md`（成功应看到阶段交接说明）。
   - `debug-workflow`：读 `references/intake.md`（应看到 D0 接单说明）。
4. **看插件信息（若有浏览器/桌面控制）**：插件页应出现条目“Vibe Coding Workframe”，副标题/图标是三节点分支图标。没有画面控制就只看包内 `locale/zh.json` 与 `icon.svg` 存在且合法，并在汇报里注明**渲染效果未人工确认**。
5. **旧独立副本**：检查 `~/.dsh/skills/ai-dev-workflow`、`~/.dsh/skills/debug-workflow` 是否存在。存在时告诉用户“插件版已生效，但旧副本还在”，建议在用户同意后移走或删除它们（运行时注册优先，但旧副本会造成版本混淆）。未经同意不要删用户文件。
6. 汇报时只陈述已验证的事实：插件 installed/版本、`application` 返回值、两个技能能否加载、资源是否可读、哪些（比如界面渲染）没能验证。

## 5. 怎么用（用户请求到来时你该做什么）

一句话：**用户点名或任务属于某个技能时，先用 `skill` 工具加载它，再严格按加载到的 `SKILL.md` 执行。**

也可以用 DSH 的显式技能命令：在消息中单独写 `/ai-dev-workflow` 或 `/debug-workflow`（`/名字` 前后要有空白，或位于整条消息的开头/结尾）。

| 用户说 / 任务 | 加载 |
|---|---|
| “按 ai-dev-workflow 开发……”“走完整工作流”“从需求到发布”“给这个程序加个功能/升个版”“用 R-ID 提个需求变更” | `ai-dev-workflow` |
| “有 bug / 报错 / 崩溃 / 数据不对 / 用户反馈这个问题 / 帮我复现 / 修这个缺陷 / 打个补丁” | `debug-workflow` |
| 只问概念、只要建议、不进入流程 | 不用加载，正常回答 |

`ai-dev-workflow` 摘要（详情以 SKILL.md 为准）：0 开工准备（git + AGENTS.md + program.md，分新建/继续）→ 1 PRD（必选）→ 2 可交互 HTML demo（必选）→ **G1 需求确认**（可改 PRD 或 demo；纯 UI 调整走 demo 重做）→ **G1.5 技术栈与打包门**（先问“你是否有确定的技术栈规划？”：选“我有技术栈规划”则由用户发送技术栈选型、只补问未覆盖的打包项；选“我不了解什么是技术栈”则走常规六问：运行时/形态/平台/体积/数据位置/签名；交付形态不限）→ 3 实现规划（变更影响表 + 复用清单 + 三档 + 开发环境与版本要求）→ **G2 计划批准**（批准消息带 TDD 指令才走 TDD）→ **3.5 开发环境就绪**（仅技术栈或打包方式有变化时；新环境子智能体检测工具链与版本，缺失时问“是否由 Agent 自行配置？”——是则给安装地址由子智能体安装并估时；或用户自装、装完再检测；仍缺失问“继续安装/回退到规划”；环境未就绪不得实现）→ 4 TDD 或普通实现 → 5 通用代码审查（BLOCKER/MAJOR 修复→复审，最多 3 轮）→ 6 安全专项复查（认证/API/密钥/上传/迁移/脚本等才触发）→ 7a 本地代码收尾（按需：修构建、本地提交/按需合并；本身不推送）→ **G3 推送并开 PR**（有新代码时由用户明确选“推送并开 PR”或“不推送，保留本地”；纯发版跳过）→ 7b 产物发布准备（版本、CHANGELOG、迁移、候选打包、回滚、干净环境测试；不提前写远端）→ **G4 发布批准**（明确版本、固定候选 commit、渠道与范围：仅本地交付，或源码已按 G3 到远端并合入发布分支后发布到 GitHub Releases）→ G4 后新开独立发布执行智能体，仅执行批准范围（本地产物交付，或推版本 tag / 建 Release / 上传列明资产并核对）。本地优先，不依赖远端；未经 G3 不 push、不开 PR，未经 G4 不发布、不推 tag、不上传资产。

`debug-workflow` 摘要：D0 接单（BUG-ID、严重级别默认值，先与用户确认）→ D1 复现（原始 RED 证据）→ **诊断确认门** → D2 定位根因 → D3 修复与回归（通用审查必选，安全审查按触发）→ D4 补丁交付（默认发补丁，**D4-P 补丁批准**由用户答复）。

执行纪律（详见各自 SKILL.md 的硬规则）：
- 每个阶段由**独立子智能体**执行：主智能体用 `subagent` 派新智能体并给它自包含的 brief。新派发必填 `description`（3–5 个词的短展示描述）和 `prompt`（自包含 brief）；可选 `name` 只能含小写字母、数字、连字符，以字母开头，不超过 32 字符，不叫 `lead`，在本会话创建的子智能体中唯一，拿不准就省略。同一阶段/同一产物的返工优先用 `send_message` **复用原智能体**（必填原智能体名 `agent` 与增量 `message`，默认上限 5 轮，重大变更才新开）；主智能体不改代码、不篡改子智能体结论，只做编排、守门与验收。
- **门只能由用户回答**：编排者不得代答、不得把沉默当批准。到门就停下，把选项用两三行说清，等用户回复。
- 技能里的相对资源路径以加载结果给出的资源基目录为准（插件包里的 `skills/<技能名>/`）；不要让用户或自己去 `~/.dsh/skills` 找它们，除非那里恰好是安装来源。
- 流程产物（PRD、demo、计划、state、审查报告、发布记录）写到**用户工作区**自己的 `.dsh/` 等约定位置，**不要写进插件包**。

## 6. 日常操作速记（供 AI 查用）

| 场景 | 你要做的事 |
|---|---|
| 用户要新功能 / 升版 | 加载 `ai-dev-workflow` → 按阶段 0 判断新建或继续（读工作区 `.dsh/program.md`、`backlog.md`、`changes/`）；之后逐步走阶段与门 |
| 用户报了已发布程序的 bug | 加载 `debug-workflow` → 从 D0 接单开始；要改需求则交回 `ai-dev-workflow` 开变更单 R-ID |
| 用户问“现在到哪一步了” | `ai-dev-workflow` 读工作区 `.dsh/runs/<slug>.state.md`（唯一进度真相，跨会话有效）；`debug-workflow` 读 `.dsh/debugs/<BUG-ID>/state.md` |
| 用户说“继续” | 重新加载对应技能，读 state 的“下一步”，从断点继续；不要重跑已通过的阶段 |
| 用户要停 / 跳过某阶段 | 可以停；门与硬规则不能由 AI 自行跳过，除非用户明确指示并记录到 state |
| 用户要版本更新/回滚怎么做（使用者视角） | 加载 `ai-dev-workflow` 后可按 `使用指南.md`（包内）§6 升版与 §7 回滚讲解 |

## 7. 升级插件

1. 向用户确认拿到的是**新的** `vibe-coding-workframe-<新版本>.tgz`，并核对哈希（若提供了 SHA256SUMS）。
2. `plugin_manager({ action: "list_bundles", limit: 100 })`，在返回的 `entries` 中按 `name` 查找 `vibe-coding-workframe` 并记录当前版本（超过 100 条时用 `offset` 翻页）。
3. 先 `plugin_manager({ action: "remove_bundle", target: "vibe-coding-workframe" })` 移除旧版；如果返回的说明要求重启，请用户重启后再继续。
4. `install_bundle` 安装新 tgz（同第 3 节），按第 4 节重新验证两个技能。
5. 用户工作区的程序、PRD、state、审查记录、发布物**不受**插件升级影响；不需要重跑已完成的流程。

## 8. 停用与卸载

- **暂停用**：`plugin_manager({ action: "set_bundle", target: "vibe-coding-workframe", enabled: false })`（或在插件页关掉开关）。两个技能下线，可以随时再启用。
- **彻底移除**：`plugin_manager({ action: "remove_bundle", target: "vibe-coding-workframe" })`。技能随插件移除；工作区产物、已交付程序保持不变。
- 如果 `~/.dsh/skills` 里仍有旧的独立技能副本，卸载插件后它们仍会生效（旧版本）——想彻底清掉，需要另行移走这些副本并告知用户。

## 9. 故障排查

| 现象 | 处理 |
|---|---|
| `skill` 加载报 `SKILL_NOT_FOUND` | 用 `plugin_manager({ action: "list_bundles", limit: 100 })` 查看 `entries` 中 `vibe-coding-workframe` 是否 installed + enabled，以及安装时的 `application`；`restart-required` 就重启 DSH 新开会话再试 |
| `plugin_manager` 报权限不足 | 需要完整权限或本次批准；审批不可用时停下报告用户，不要换别的办法手写 profile |
| `install_bundle` 返回 `already-installed` | 已装同版本：直接验证；要升级按第 7 节先移除 |
| 返回 `pendingBuilds` | 本包没有构建脚本，属异常：不要批准，报告用户 |
| 技能能加载但资源读不到 | 用 skill 加载结果里给出的资源基目录解析相对路径；确认安装包 tgz 里含 `skills/` 目录（本包 `files` 已包含） |
| 插件页图标或描述不对 | 检查 `locale/zh.json`、`locale/en.json`、`icon.svg` 是否都在包里；无界面控制时汇报“渲染未确认” |
| 两个技能内容跟最新文件不一致 | 可能装的是旧版：看 `list_bundles` 结果中的版本；按第 7 节升级 |

## 10. 包内结构（排障用）

```
vibe-coding-workframe-1.3.1.tgz
└─ package/
   ├─ package.json          name=vibe-coding-workframe, version=1.3.1, engines.dsh=^0.4.0-rc.1, dsh.bundle.patch=./cordis.patch.yml
   ├─ cordis.patch.yml      insert: id=vibe-coding-workframe, name='vibe-coding-workframe'
   ├─ index.js              apply(ctx)：读取 skills/<name>/SKILL.md，ctx.skills.register(两者)
   ├─ locale/zh.json|en.json   meta.title / meta.description
   ├─ icon.svg              36×36 分支流程图图标
   ├─ README.md             插件说明（插件详情页回退显示）
   ├─ docs/AI-INSTALL-AND-USAGE.md   ← 本文件
   └─ skills/
      ├─ ai-dev-workflow/   SKILL.md、README.md、使用指南.md、references/、templates/
      └─ debug-workflow/    SKILL.md、README.md、references/、templates/
```

## 11. 一句话速记

安装：`plugin_manager({ action: "install_bundle", target: "<tgz 绝对路径>", enabled: true })`；验证：`skill({ name: "ai-dev-workflow" })` 与 `skill({ name: "debug-workflow" })` 都能加载、资源可读；使用：点名技能或 `/名字` 显式调用 → 加载 → 按 `SKILL.md` 分阶段执行；升级：`remove_bundle` + 安装新 tgz；卸载：`remove_bundle`。
