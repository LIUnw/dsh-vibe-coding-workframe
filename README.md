# Vibe Coding Workframe（vibe-coding-workframe）

GitHub 仓库：[LIUnw/dsh-vibe-coding-workframe](https://github.com/LIUnw/dsh-vibe-coding-workframe)

一个 Host-only 的 DeepSeek Harness 插件（组合包 / bundle），把两套工作流技能一起装进 DSH：
`ai-dev-workflow`（从需求到软件发布）与 `debug-workflow`（已发布程序的缺陷修复）。
技能正文、参考文件、模板与图示都随插件包分发，**不需要**再复制到 `~/.dsh/skills`。

- 包名：`vibe-coding-workframe`　版本：`1.1.0`　插件行 id：`vibe-coding-workframe`
- 入口：`index.js` 的 `apply(ctx)` 调用 `ctx.skills.register(...)` 注册两个技能（`inject: ['skills']`）
- 无第三方依赖、无安装脚本、无构建步骤、无网络访问

## 包含的技能

| 技能 | 什么时候用 | 主线 |
|---|---|---|
| `ai-dev-workflow` | 新功能、升版、需求新增；用户说“按流程开发”“走完整工作流”“从需求到发布” | 阶段 0 开工准备（git + AGENTS.md + program.md）→ 1 PRD（必选）→ 2 可交互 HTML demo（必选）→ **G1 需求确认** → **G1.5 打包方式** → 3 实现规划（增量）→ **G2 计划批准** → 4 TDD 实现 → 5 通用代码审查 → 6 安全专项复查（触发时）→ 7a 本地代码收尾（按需）→ **G3 是否推送并开 PR（有新代码时）** → 7b 候选产物准备 → **G4 发布批准（仅本地 / GitHub Releases）** → 按批准范围交付或执行发布 |
| `debug-workflow` | 已发布程序的缺陷：报错、崩溃、数据不对、复现、修缺陷、打补丁 | D0 接单 → D1 复现 → 诊断确认门 → D2 定位根因 → D3 修复与回归 → D4 补丁交付 → D4-P 补丁批准 |

两套流程都由独立子智能体逐阶段执行，主智能体只负责编排、守门与验收。skill 加载后会给出资源基目录，按相对路径读取包内
`skills/<技能名>/references/`、`skills/<技能名>/templates/` 即可（例如 `ai-dev-workflow` 的 `使用指南.md`、
`flowchart.html`）。`ai-dev-workflow` 的交付形态由 G1.5 决定（便携目录/zip、安装器、系统服务、服务端等均可），
本地优先且不依赖远端；有新代码时在 7a 后由 **G3** 人工决定是否推送任务分支并开 PR，**G4** 才批准版本和发布范围，
可仅本地交付，也可在源码已合入发布分支后发布到 GitHub Releases；`debug-workflow` 独立可用，也可与 `ai-dev-workflow` 用 BUG-ID / R-ID 交接。

### 1.1.0 更新

- 恢复 **G3 推送门**：有新代码时 7a 后由用户选“推送并开 PR”或“不推送，保留本地”；不配置远端仍可完整本地交付，纯发版跳过 G3。
- **G4 明确批准范围**：可仅本地交付，也可批准到 GitHub Releases（本次任务源码须已按 G3 到远端并合入发布分支；7b 在其上追加的版本与发布记录提交随 tag 固定）；批准后才推版本 tag、建 Release 并上传列明资产，打包程序作为 Release 附件，不提交进源码仓库。
- 更新主技能规则、G3 参考文件、交接模板、发布清单、使用指南与交互流程图；移除旧静态 `workflow.html`，保留单一交互图示 `flowchart.html`。

## 安装

环境要求：带 `ctx.skills`（`@deepseek-ai/dsh-skill`）的 DSH Host。本插件已在 DSH `0.3.0-rc.3` 桌面 profile 上验证。

### 方式一：使用仓库中的安装包（推荐）

克隆仓库（或下载仓库 ZIP 并解压）：

```powershell
git clone https://github.com/LIUnw/dsh-vibe-coding-workframe.git
```

**推荐交给 DSH 里的 AI 助手**：把 `dist/vibe-coding-workframe-1.1.0.tgz` 的绝对路径和
`docs/AI-INSTALL-AND-USAGE.md` 交给它，让它用 `plugin_manager` 的 `install_bundle` 安装并验证。

手工核心只有一步（需要完整权限）：

```
plugin_manager({ action: "install_bundle", target: "<仓库绝对路径>/dist/vibe-coding-workframe-1.1.0.tgz", enabled: true })
```

- 成功返回 `application: "applied"`（已生效）或 `restart-required`（重启 DSH 后生效）；随后用 `skill` 工具加载两个技能确认。
- 不要手改 profile 的 `package.json` / `cordis.patch.yml`，不要把技能解压到 `~/.dsh/skills`。
- 如果以前把单个技能复制到过 `~/.dsh/skills/ai-dev-workflow` 或 `debug-workflow`：插件版由运行时注册，优先于用户目录副本；
  建议在插件验证通过后移除旧副本，避免以后改版时两套内容混淆。

### 方式二：从源码重新打包

在仓库根目录运行：

```powershell
npm pack --pack-destination dist
```

生成的 `dist/vibe-coding-workframe-<version>.tgz` 与仓库内的安装包用法相同；打包步骤不会改动用户工作区。

## 开关、升级与卸载

| 操作 | 做法 | 效果 |
|---|---|---|
| 停用 | `plugin_manager` `set_bundle`（`vibe-coding-workframe`, enabled:false）或插件页开关 | 两个技能下线；重新启用即恢复 |
| 升级 | `remove_bundle` 后 `install_bundle` 新的 tgz，再按指南验证 | 用户工作区里的程序、PRD、state 等不受影响 |
| 卸载 | `plugin_manager` `remove_bundle` | 插件与两个技能移除；已生成的工作区文件不受影响；旧独立副本若仍在会重新生效 |

## 包结构

```
vibe-coding-workframe/
  package.json                   dsh.bundle.patch → cordis.patch.yml；exports ./locale/*.json、./icon
  cordis.patch.yml               insert: id vibe-coding-workframe, name vibe-coding-workframe
  index.js                       apply(ctx) → ctx.skills.register(两个技能)
  locale/zh.json, en.json        meta.title / meta.description（无 detail 文档，详情页回退使用本 README）
  icon.svg                       36×36 分支流程图图标
  docs/AI-INSTALL-AND-USAGE.md   给 AI 的安装与使用操作指南
  skills/ai-dev-workflow/…       SKILL.md + references/ + templates/ + 使用指南.md + README.md + flowchart.html + examples/
  skills/debug-workflow/…        SKILL.md + references/ + templates/ + README.md
```

## 开发与打包

- 技能源码位于本仓库的 `skills/ai-dev-workflow/` 与 `skills/debug-workflow/`；插件入口、清单和元数据分别是根目录的 `index.js`、`cordis.patch.yml`、`package.json`。
- 修改技能后同步更新 `package.json` 中的版本号，再运行 `npm pack --pack-destination dist` 重新生成安装包。
- 打包产物 `dist/vibe-coding-workframe-<version>.tgz` 就是安装包；把它和 `docs/AI-INSTALL-AND-USAGE.md` 放一起即可交付。
- 限制：仅支持带 `ctx.skills`（`@deepseek-ai/dsh-skill`）的 DSH Host；在本机 DSH `0.3.0-rc.3` 桌面 profile 上验证通过。
  本插件不自动迁移或删除 `~/.dsh/skills` 下的旧独立副本。
