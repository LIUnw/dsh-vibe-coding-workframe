# 验收脚本与编排者复跑

手工点一遍不算验收：不可复现、无法回归、换个人就漏。凡是能自动断言的行为，都要落成脚本。

## 规则

1. **计划阶段就要定手段**：`templates/plan-template.md` §9 的每条验收标准必须标「自动 / 手工」；标「自动」的写清脚本路径与断言，标「手工」的写清操作步骤和观察点。
2. **实现阶段产出脚本**：`scripts/accept/`（无 `scripts/` 约定则 `.dsh/accept/`），至少一个入口：
   - `npm run accept` 或 `node scripts/accept/smoke.mjs`；
   - 退出码 0 = 全过，非 0 = 有失败；逐条打印 `PASS/FAIL <编号> <说明>`。
3. **编排者必须自己跑**：阶段 4 验收和阶段 7 收尾各跑一次，把命令与结果写进 state 的「验证记录」。子智能体说"验证过了"不算。
4. **不伪造**：跑不起来的验收项标 `SKIP` 并写原因；禁止把未验证写成通过。

## GUI / Electron

用 Chrome DevTools Protocol 驱动真实窗口，不引入 Playwright 也能做：

1. 启动：`<electron.exe> . --remote-debugging-port=9222`。参数必须放在应用路径之后；放在前面会被当成 Electron 自己的参数而报 `bad option`。
2. **先清环境变量**：若机器上设有 `ELECTRON_RUN_AS_NODE=1`，Electron 会以纯 Node 运行，`app.requestSingleInstanceLock` 等 API 为 `undefined`。启动前移除该变量（子进程 env 里 delete）。
3. 连接：`GET http://127.0.0.1:9222/json` 取页面 `webSocketDebuggerUrl`，用 WebSocket 发 `Runtime.evaluate` 执行断言；截图用 `Page.captureScreenshot`。
4. 断言内容：元素存在与文案、点击/输入后的状态、无 `console.error`、关键持久化（关窗重开仍在）、单实例、降级横幅等。
5. 打包后的 exe 同样受环境变量影响，验收打包产物时也要清 `ELECTRON_RUN_AS_NODE`。

## Web

- 有 Playwright 就用 Playwright（`page.goto` + 断言 + 截图）。
- 没有就用 CDP 连无头/有头 Chrome，断言同上。

## CLI

- `spawn` 目标命令，断言 stdout/stderr、退出码、文件副作用；覆盖正常、空输入、非法参数。

## 产物与记录

```text
scripts/accept/
  smoke.mjs        # 入口，串起所有断言
  cdp.mjs          # 可选：CDP 连接辅助
  shots/           # 可选：截图
```

state 的验证记录写成一行：`node scripts/accept/smoke.mjs`：PASS 12 / FAIL 0（2026-11-20 02:21）。

## 反模式

- 只截图不断言（看不出回归）。
- 用固定 `sleep` 代替等待条件（慢机器必挂）。
- 在验收脚本里改业务数据导致不可重复。
- 把手工步骤写成"看界面正常"这种无法判定的描述。
