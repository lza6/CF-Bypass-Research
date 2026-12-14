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
