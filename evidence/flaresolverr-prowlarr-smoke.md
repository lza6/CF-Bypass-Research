# FlareSolverr 兼容层 · Prowlarr 真机冒烟（B-P1-1，2026-12-28）

## 环境

- Prowlarr 3.2.1.5871（`linuxserver/prowlarr:latest`，Docker，端口 9696）
- 本服务真实进程：`.venv/Scripts/python.exe solver/service.py --port 8878 --no-auth`（camoufox 后端，`CF_GEOIP=0`，内存缓存）
- 容器 → 宿主：`http://host.docker.internal:8878/`（Docker Desktop 端口转发可达宿主 127.0.0.1 监听）
- Prowlarr 3.x 的 FlareSolverr 代理设置只有 Host / Request Timeout（无自定义头字段），冒烟用 `--no-auth`；鉴权路径由 `tests/test_flaresolverr_compat.py` 覆盖

## 步骤与结果

1. **Indexer Proxy（FlareSolverr）**：`POST /api/v1/indexerproxy`
   `{"name":"FlareSolverr","implementation":"FlareSolverr","fields":[{"name":"host","value":"http://host.docker.internal:8878/"},{"name":"requestTimeout","value":60}]}`
2. **Proxy Test（修复前）**：`POST /api/v1/indexerproxy/test` → HTTP 500
   - 服务端事件：`flare_v1 ok=false error_code=unsolved stage=wait ms=60213`
   - Prowlarr 日志：`Proxy validation failed ... 500 ... {"status":"error","message":"Error: 60s 内未取得 cf_clearance"}`
   - 根因：Prowlarr `FlareSolverr.Test()` 打 `https://prowlarr.servarr.com/v1/ping`（`ProwlarrCloudRequestBuilder.Services` = `https://prowlarr.servarr.com/v1/` + `/ping`）——无盾页面；旧 `request.get` 一律要求 cf_clearance → 等满 maxTimeout 报 unsolved。
   - 修复：`request.get` 先做与 `route=auto` 同一套探测（`_probe_for_route` + `route.decide`），无盾 → 跳过求解直接一次性回放返回页面；不支持的防护 → 立即 error 信封（只对「无 proxy 且要回放」的请求探测）。
3. **Proxy Test（修复后）**：`POST /api/v1/indexerproxy/test` → HTTP 200 `{}`；服务端事件 `flare_v1 ok=true ms=2459`
4. **启用 + 打标签**：`POST /api/v1/tag {"label":"flaresolverr"}` → id=1；`PUT /api/v1/indexerproxy/1` 置 `enable=true, tags=[1]`（Prowlarr `IndexerHttpClient.GetProxies` 按 `definition.Tags ∩ proxy.Tags` 匹配；新建校验 `Id==0` 无匹配时回退到 FlareSolverr）
5. **添加真实索引器 1337x（CF 保护）**：`POST /api/v1/indexer`（Cardigann，`tags=[1]`）→ 201；服务端事件 `flare_v1 ok=true ms=2098`、`ms=1022`
6. **Indexer Test**：`POST /api/v1/indexer/test` → HTTP 200 `{}`；服务端事件 `flare_v1 ok=true ms=30497`（真实浏览器求解 + 回放）
7. **真实搜索**：`GET /api/v1/search?query=ubuntu&indexerIds=1&type=search` → 200，80 条结果（1337x）；服务端事件 `flare_v1 ok=true ms=1202`

服务端 `/logs` 全程 5 条 `flare_v1` 事件全部 `ok=true`（2459 / 2098 / 1022 / 30497 / 1202 ms）。

## 清理

- `docker rm -f prowlarr-smoke`；`POST http://127.0.0.1:8878/shutdown`
