// 示例：代码审查 fan-out
// 这是 DSH `workflow` 工具的 script 参数内容（纯 JS 函数体，不是模块）。
// 仅在用户明确要求 workflow，或属于大规模多智能体编排时使用；
// 一两个普通委派不需要它：由编排者直接并行启动只读 subagent 即可。
// 调用时配合：
//   meta: { name: "review-fanout", description: "按文件并行审查并汇总", phases: [{title:"逐文件审查"},{title:"汇总"}] }
//   args: { repo: "E:\\path\\to\\repo", base: "origin/main", files: ["src/a.ts", "src/b.ts"] }
// 只审查，不修改文件。

const { repo, base, files } = args

const schema = {
  type: 'object',
  properties: {
    file: { type: 'string' },
    verdict: { type: 'string', enum: ['approve', 'request_changes'] },
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          severity: { type: 'string', enum: ['BLOCKER', 'MAJOR', 'MINOR', 'NIT'] },
          location: { type: 'string' },
          issue: { type: 'string' },
          fix: { type: 'string' },
        },
        required: ['severity', 'location', 'issue', 'fix'],
        additionalProperties: false,
      },
    },
  },
  required: ['file', 'verdict', 'findings'],
  additionalProperties: false,
}

phase('逐文件审查')
log(`并行审查 ${files.length} 个文件`)

const reviews = await parallel(
  files.map((file) => () =>
    agent(
      [
        '你是独立代码审查者，只读，不修改任何文件。',
        `仓库：${repo}`,
        `基线：${base}`,
        `审查文件：${file}`,
        `先运行 git diff ${base} -- "${file}" 看本次改动，再读该文件与直接调用方。`,
        '重点：正确性、边界条件、错误处理、契约兼容、并发/状态、可维护性、测试质量。',
        '只报本次改动引入的问题；每条给出 file:line、问题、可执行的修法。',
        '没有发现问题就给 verdict=approve 和空数组，不要编造。',
      ].join('\n'),
      { label: file, phase: '逐文件审查', schema },
    ),
  ),
)

phase('汇总')
const ok = reviews.filter(Boolean)
const blocked = ok.filter((r) => r.verdict === 'request_changes')
const count = (level) =>
  ok.reduce((n, r) => n + r.findings.filter((f) => f.severity === level).length, 0)

return {
  reviewed: ok.length,
  failed: files.length - ok.length,
  blocked: blocked.map((r) => r.file),
  summary: {
    BLOCKER: count('BLOCKER'),
    MAJOR: count('MAJOR'),
    MINOR: count('MINOR'),
    NIT: count('NIT'),
  },
  findings: ok,
}
