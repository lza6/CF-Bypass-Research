# code-review-checklist

适用：任何 diff 提交前/复审轮。心态：有罪推定；评估成品不评估意图。

**先判路径归属再判发现**：复审按域切 diff，跨域引用会被读成「文件不存在 / 数值不一致」——
2026-12-14 实证三例：`site/package.json` 引用的脚本在 `site/scripts/`、`docs/facts.json` 在 tests 域、
`benchmarks.ts` 与 `facts.json` 分属两域。先 `git ls-tree`/`git grep` 确认对方是否存在，再降级或改域边界。

通用必查：
1. 安全：SSRF（内网/元数据地址）、鉴权缺失、敏感信息泄漏（token 原文/指纹只入日志不入响应）、注入面。
2. 并发：缓存读写锁、单飞去重、token 首启竞争、连接生命周期。
3. 错误路径：畸形 JSON/超长 body/超时/中途断开时审计行是否仍写、资源是否释放。
4. 契约：openapi/API.md 与代码一致；枚举/状态码/时间格式一致。
5. 测试真实性：断言不是自我循环；改坏实现能变红（用变异法抽检）。
6. 缓存与 TTL：expires_at=0 不入缓存；按域共享缓存不得夹带请求级凭证。
7. Python 特有：裸 except、可变默认参数、全局状态、import *。
8. TS/站点：null 检查、useEffect 依赖、key、aria 语义、CSP 兼容（evaluate 传箭头函数）。
9. 假实现标志：TODO 当作完成、mock 描述为集成、删测试放宽断言。
10. 部署形态：`basePath` 下任何手写 `<a href="/...">`/`src="/..."` 都是 404 源；链接必须走统一前缀层（`lib/paths.ts::withBasePath`）。
11. SSR 可见性：`initial={{opacity:0}}` 一类客户端动画会让 SSR HTML 永久隐藏；渐进增强必须保证无 JS 可见。

输出：Summary / Critical Issues(file:line) / Required Changes / Suggestions / Verdict。
闭环：发现问题 → 修复 + 补回归 → 复验该领域（≤3 轮）；FAIL 的每条必须由实现者最小复现后再修或据理驳回。

## 前置读取

`policy.md`、`AGENTS.md`、`evidence/code-review-*.md`（既有结论与域边界）、`git diff <base>..HEAD --stat`、被审域的测试与 `docs/facts.json`（数字基准）。

## 验收标准

- 每条 Critical/High 带 `file:line` + 触发路径 + 最小复现或据实驳回理由。
- 报告首行 `VERDICT: PASS|FAIL`（`review_diff.py` 只认行首），FAIL 必须列出未闭环项。
- 复审轮只复验修复点与相邻回归，不重复已通过且未受影响的项（默认 ≤3 轮）。

## 证据要求

- 报告落盘 `evidence/code-review-<area>.md`；发现的每个问题写清文件、行、复现步骤或反证。
- 复审结论对应到具体 diff 范围（`--base` 或提交 SHA），不针对过期 diff 下结论。

## 回滚

- 审查不通过时实现者按报告修复并补回归；确需回退的实现改动走 `git revert <sha>`，测试与文档同步回退。
- 复审报告本身是证据，不手工改写旧报告；新一轮追加带日期的文件或段落。

## 常见坑

- 未提交改动在 `review_diff.py --base` 下只记 NOTE 不阻断——审工作树改动要先 commit 再跑，或人工看 `git diff`。
- 子代理容易把跨域文件判成"不存在"（见上文路径归属）。
- 站点 `site/**` 在 `PROD_PATHS` 内，改站点代码后旧 `site-acceptance.json` 立即失效，需重做站点部署与复审。
- Windows 下用 Python `Path.write_text` 改已跟踪文本文件会把 LF 写成 CRLF（整文件进出 diff，`git blame`/复审全被噪声淹没；v6.10.2 的 `site/content/site.ts` 踩过，r13 抓出）——改完先看 `git diff --stat` 是否整文件重写；要保留 LF 用二进制读写或 `open(..., newline='')`。
