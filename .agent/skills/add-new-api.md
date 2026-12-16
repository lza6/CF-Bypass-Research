# add-new-api

适用：给 solver 服务新增 HTTP 端点，或改既有端点契约。

前置读取：`policy.md`（门禁）、`docs/API.md`（契约源）、`docs/openapi.json`、`solver/service.py` 路由表、`docs/项目规格.md`（边界）。

步骤：
1. 读 `solver/service.py` 现有路由与校验骨架，复用 `request.py` 的解析/校验函数，不新造解析层。
2. 设计契约：参数/返回/错误码先写进 `docs/API.md` + `docs/openapi.json`，错误码复用 `solver/errors.py`。
3. 编码：handler 里鉴权 → 校验 → 业务 → 审计行；异常走 `SolveError` 映射。
4. 测试：`tests/` 加正常/边界/鉴权/畸形输入用例；`node scripts/validate-openapi.mjs` 必须 exit 0。
5. 文档：API.md、README 端点表、站点 `site/content/site.ts` 的 docs 页端点表同步。
6. 验收：`run.py verify`（15 步）绿；涉及 UI 时 `run.py ui`。
7. 部署：按 `计划书/` 发版流程；回滚=revert 对应 commit。

验收标准：openapi 一致性门禁绿、新端点测试覆盖正常+边界+鉴权、文档三处同步。
证据：测试输出、validate-openapi 输出、`evidence/<task>.json`。
常见坑：改 `service.py` 后 `facts.json` 的 `service_py_lines` 会漂移——改完跑 `validate-docs --write` 并同步 `docs/项目规格.md` 的 L7 行数。

## 回滚

- 代码与契约一起 revert：`git revert <sha>`（禁止 reset --hard / force push）；`docs/API.md`、`docs/openapi.json`、README/站点端点表与 `solver/service.py` 必须同批回退，否则 `validate-openapi`/`validate-docs` 继续红。
- 若端点已上线：先确认无调用方再回退；回退后重跑 `run.py verify` 与 `run.py e2e`。
