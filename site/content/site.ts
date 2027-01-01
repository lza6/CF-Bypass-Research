export type Locale = "zh" | "en";
export type PageKey =
  | "home"
  | "how"
  | "benchmarks"
  | "docs"
  | "security"
  | "changelog"
  | "styleguide";

export type NavKey = Exclude<PageKey, "styleguide">;

export type Dict = {
  locale: Locale;
  htmlLang: string;
  meta: Record<NavKey, { title: string; description: string }>;
  nav: {
    home: string;
    how: string;
    benchmarks: string;
    docs: string;
    security: string;
    changelog: string;
    language: string;
    theme: string;
    github: string;
    menu: string;
  };
  home: {
    h1Accent: string;
    h1Rest: string;
    lede: string;
    stageCurrent: string;
    stageHint: string;
    ctaPrimary: string;
    ctaSecondary: string;
    metrics: { benchmarkId: string; label: string }[];
    capabilitiesTitle: string;
    capabilities: { title: string; body: string }[];
    pipelineTitle: string;
    pipelineLede: string;
    stages: { name: string; body: string }[];
    sceneTitle: string;
    sceneLede: string;
    dataTitle: string;
    dataLede: string;
    dataCta: string;
    limitationsTitle: string;
    limitations: string[];
    faqTitle: string;
    faqs: { q: string; a: string }[];
    codeTitle: string;
    codeLede: string;
    ctaTitle: string;
    ctaBody: string;
  };
  how: {
    title: string;
    lede: string;
    sections: { title: string; body: string }[];
    codeTitle: string;
    codeLede: string;
  };
  benchmarks: {
    title: string;
    lede: string;
    methodTitle: string;
    method: string[];
    limitationsTitle: string;
    limitations: string[];
    tableTitle: string;
    chartTitle: string;
  };
  docs: {
    title: string;
    lede: string;
    quickstart: string[];
    endpointsTitle: string;
    endpoints: { path: string; body: string }[];
    linksTitle: string;
    links: { label: string; href: string }[];
  };
  security: {
    title: string;
    lede: string;
    sections: { title: string; body: string }[];
  };
  changelog: {
    title: string;
    lede: string;
    items: { version: string; date: string; body: string }[];
  };
  styleguide: {
    title: string;
    lede: string;
    paletteTitle: string;
    typeTitle: string;
    componentsTitle: string;
  };
  footer: {
    disclaimer: string;
    trademark: string;
    updated: string;
    license: string;
  };
};

export const SITE = {
  name: "CF Solver",
  repo: "https://github.com/lza6/CF-Bypass-Research",
  license: "MIT",
  owner: "lza6",
  updatedAt: "2027-01-01",
} as const;

export const PAGES: Record<
  PageKey,
  { zh: string; en: string; index: boolean; nav: boolean }
> = {
  home: { zh: "/", en: "/en/", index: true, nav: true },
  how: {
    zh: "/how-it-works/",
    en: "/en/how-it-works/",
    index: true,
    nav: true,
  },
  benchmarks: {
    zh: "/benchmarks/",
    en: "/en/benchmarks/",
    index: true,
    nav: true,
  },
  docs: { zh: "/docs/", en: "/en/docs/", index: true, nav: true },
  security: { zh: "/security/", en: "/en/security/", index: true, nav: true },
  changelog: {
    zh: "/changelog/",
    en: "/en/changelog/",
    index: true,
    nav: true,
  },
  styleguide: {
    zh: "/styleguide/",
    en: "/en/styleguide/",
    index: false,
    nav: false,
  },
};

export const NAV_KEYS: NavKey[] = [
  "home",
  "how",
  "benchmarks",
  "docs",
  "security",
  "changelog",
];

const zh: Dict = {
  locale: "zh",
  htmlLang: "zh-CN",
  meta: {
    home: {
      title: "Cloudflare 过盾 — CF Solver｜缓存热路径 <3ms",
      description:
        "纯协议优先的 Cloudflare 过盾服务：一次求解，25 分钟内回放（默认上限 1500 秒，cookie 自带 expires 时取较小值）；缓存热路径 p99 2.93ms；支持 cf_clearance、Turnstile token 与 route=auto。仅用于授权测试。",
    },
    how: {
      title: "工作原理 — CF Solver｜检测、求解、凭证、回放",
      description:
        "从 34 厂商特征检测到 cfsolve / pydoll / Camoufox / FlareSolverr 回落链，再到 cf_clearance 与同 UA 回放，逐段说明每一步的真实行为与失败模式。",
    },
    benchmarks: {
      title: "实测数据 — CF Solver｜每个数字都有日期与条件",
      description:
        "数据表覆盖同站 A/B 18.43s、缓存热路径 p99 2.93ms、无盾站 0.55s 放行与测试基线；每个数字标注日期、条件、来源与已知限制，不写搜索量与成功率。",
    },
    docs: {
      title: "文档 — CF Solver｜快速开始与 API",
      description:
        "本地启动、/solve、/detect、/health、/status、/logs、/stats、/metrics 的入口；Go、Python、curl 示例；完整 API 链接到仓库 docs。",
    },
    security: {
      title: "安全与授权使用 — CF Solver",
      description:
        "仅用于安全研究与授权测试。说明授权边界、数据处理、披露方式、与 Cloudflare, Inc. 的非关联声明与免责声明；不提供目标清单、批量扫描入口或绕过访问控制的教程。",
    },
    changelog: {
      title: "版本记录 — CF Solver｜6.12.0",
      description:
        "6.12.0：FlareSolverr /v1 兼容层支持 request.post——urlencoded 表单回放、307/308 保方法重定向、returnOnlyCookies 仍发 POST；复审 r1–r3 收口。",
    },
  },
  nav: {
    home: "首页",
    how: "原理",
    benchmarks: "实测",
    docs: "文档",
    security: "安全",
    changelog: "版本",
    language: "English",
    theme: "切换深浅主题",
    github: "GitHub",
    menu: "打开菜单",
  },
  home: {
    h1Accent: "Cloudflare 过盾",
    h1Rest: "：把挑战变成可复放的凭证",
    lede: "一次求解，25 分钟内用同一对 cookie + UA 回放（默认上限 1500 秒）；缓存热路径 p99 2.93ms。纯协议 cfsolve 打头，pydoll / Camoufox / FlareSolverr 按序兜底。",
    ctaPrimary: "在本地跑起来",
    ctaSecondary: "查看 API 文档",
    stageCurrent: "当前节点：",
    stageHint: "静态演示：文案与 /how-it-works 同源，不含实时数据。",
    metrics: [
      { benchmarkId: "solve.cfsolve.same-site", label: "同站 A/B 最快" },
      { benchmarkId: "replay.cached.p99", label: "缓存热路径 p99" },
      { benchmarkId: "route.auto.no-shield", label: "无盾站放行" },
    ],
    capabilitiesTitle: "它解决什么",
    capabilities: [
      {
        title: "一次求解，25 分钟回放",
        body: "cf_clearance 与域名 + 出口 IP + UA 绑定。服务保存这一对，回放不再启动浏览器；热路径零 Python 参与。",
      },
      {
        title: "route=auto 不白等",
        body: "34 厂商特征预检测：无盾直接过，不支持的站直接拒绝，已识别的盾自动分发到对应后端。",
      },
      {
        title: "多进程共享缓存",
        body: "SQLite/WAL 单文件缓存跨进程共享；失败摘除 2s、回归 28s；403 自愈重解一次，调用方无感。",
      },
    ],
    pipelineTitle: "一条真实的回落链",
    pipelineLede:
      "不是拓扑图，是调用顺序。每个节点都可以在 /docs 找到对应字段；鼠标或键盘聚焦可看说明。",
    stages: [
      { name: "Domain", body: "目标域名与 URL；先用 /detect 判断有没有盾。" },
      {
        name: "Detect",
        body: "34 厂商特征；无盾站直接放行，不认识的目标拒绝。",
      },
      {
        name: "cfsolve",
        body: "Rust 纯协议：JS VM + 环境快照回放，无浏览器进程。",
      },
      {
        name: "pydoll",
        body: "CDP 直连 Chrome，零 WebDriver；纯协议不适用时的第一层浏览器。",
      },
      {
        name: "Camoufox",
        body: "C++ 层指纹篡改的 Firefox；代价是启动慢、内存高。",
      },
      { name: "FlareSolverr", body: "最后兜底；兼容既有生态。" },
      { name: "Token", body: "cf_clearance + UA 成对返回；绑定出口 IP。" },
      {
        name: "Replay",
        body: "同 UA、同 cookie、同出口 IP；缓存命中直接回放。",
      },
    ],
    sceneTitle: "把流水线放进空间里",
    sceneLede:
      "这是装饰性 3D 场景，真实信息在旁边的文本列表里；WebGL 不可用、低端设备或 reduced-motion 时自动退化为静态图。",
    dataTitle: "实测数据摘要",
    dataLede:
      "四个关键数字，每个都带日期、条件与来源；完整方法与已知限制见实测数据页。",
    dataCta: "查看全部实测数据",
    limitationsTitle: "已知限制（必须读）",
    limitations: [
      "managed challenge 的回放按站点而异：2026-11-04 曾把 udemy 回放成功误判为挑战页（整页子串误报，v5.0.2 已修正判据），修正后回放实测 200 / 306,752B；本版仍不声称所有 managed challenge 都能回放。",
      "2026-11-03 的新挑战脚本：反混淆与 46 字段 payload 已打穿，stage2 响应程序分析未收敛；回落链会自动落 Camoufox。",
      "clearance 绑定出口 IP：代理池登记值与实测值不一致会静默 403；先用 /detect 与出口实测校验。",
      "可用性站点相关：steamdb / udemy / quora 对当前 persona 不弹挑战，glassdoor.com 会国家跳转失败。",
    ],
    faqTitle: "常见问题",
    faqs: [
      {
        q: "纯协议为什么行 / 不行？",
        a: "现场编造环境不行：CF 校验的是环境真实性，22 项能力缺 12 项。回放真实浏览器录制的环境快照可行：cfsolve 同站 A/B 18.43s，快于 Camoufox 19.56s。",
      },
      {
        q: "和 FlareSolverr 有什么区别？",
        a: "FlareSolverr 是浏览器兜底。本项目纯协议优先，失败才回落浏览器，并把缓存与回放做成主路径；热路径不需要 Python 参与。",
      },
      {
        q: "需要浏览器吗？",
        a: "--pure-only 是 72MB、无浏览器进程的模式；其他模式按回落链启动，只有纯协议失败才起浏览器。",
      },
      {
        q: "缓存多久？",
        a: "默认 25 分钟窗口（--ttl 1500 秒上限；cookie 自带 expires 时取较小值）；--prewarm 可以在过期前主动续期，把贵操作挪出请求路径。",
      },
      {
        q: "失败了怎么办？",
        a: "403 自愈会重解一次；仍失败则按回落链切换后端。每次尝试都写入 /health 的 attempts 轨迹。",
      },
      {
        q: "cf_clearance 能复用多久？",
        a: "默认 25 分钟窗口（--ttl 1500 秒上限；cookie 自带 expires 时取较小值），且与 cookie + UA + 求解出口 IP 绑定；复用时不启动浏览器，缓存热路径 p99 2.93ms。过期后由 --prewarm 或下一次请求重新求解。",
      },
      {
        q: "Turnstile token 和 cf_clearance 有什么区别？",
        a: "Turnstile token 由目标站 sitekey 上下文签发、用于单次表单提交；cf_clearance 是站点级通行 cookie。求解路径按挑战类型选择，实测口径见 /benchmarks。",
      },
      {
        q: "这是 ScraperAPI 之类的抓取 API 替代吗？",
        a: "不是同一层：托管抓取 API 替你抓页面并按次计费；本项目是本地求解器，出口、缓存与调用方都在你手里。对比点是求解链与回放，见 /benchmarks 的实测。",
      },
    ],
    codeTitle: "在本地跑起来",
    codeLede:
      "下面是本地调用，不是在线 demo。公开站不持有任何求解凭证，也不提供在线求解入口。",
    ctaTitle: "先读证据，再决定要不要跑",
    ctaBody:
      "实测数字、失败模式、API 契约都在仓库里。公开站只做入口，不复制事实源。",
  },
  how: {
    title: "工作原理：检测 → 求解 → 凭证 → 回放",
    lede: "从检测到回放的一条完整过盾链路：每一步都能在仓库里找到实现与实测；这里给的是失败模式，不是营销话术。",
    sections: [
      {
        title: "1. 检测：先判断有没有盾",
        body: "34 厂商特征；无盾站 0.55s 放行、0 次求解。已识别的盾自动分发到对应后端；不支持的站直接拒绝，避免白等 45s。",
      },
      {
        title: "2. 求解：纯协议优先",
        body: "cfsolve 用 JS VM + 录制环境快照回放，同站 A/B 18.43s，快于 Camoufox 19.56s。纯协议失败才按 pydoll → Camoufox → FlareSolverr 回落。",
      },
      {
        title: "3. 凭证：获取 cf_clearance + UA 成对保存",
        body: "cf_clearance 与域名 + 出口 IP + UA 绑定。服务保存 cookie + UA 成对值；UA 不进缓存键，回放用这一对。实测 463B。",
      },
      {
        title: "4. 回放：同 UA、同 cookie、同出口",
        body: "缓存命中热路径零 Python 参与：5589 QPS / p99 2.93ms / 0 错。回放 200、1.3–1.7s；二次调用 cached=true。",
      },
      {
        title: "5. 失败模式：写清楚，不藏",
        body: "managed challenge 回放按站点而异（2026-11-04 udemy 回放曾被误判为挑战页，v5.0.2 修正判据后为 200 / 306,752B）；新脚本 stage2 未收敛；出口 IP 不匹配会静默 403；可用性站点相关。",
      },
      {
        title: "6. 检测面与替代方案：别和指纹对着干",
        body: "Cloudflare bot management 不只看 IP：puppeteer / nodriver / playwright 这类 CDP 驱动的无头浏览器常被判为自动化而 403；纯 HTTP 路线按 curl_cffi 的 JA3 指纹与录制快照对齐，Camoufox 兜底真实浏览器指纹。所以先 /detect 看盾的类型和证据，再选路线。",
      },
    ],
    codeTitle: "三个最小调用",
    codeLede:
      "curl、Go、Python 都是本地调用；参数与响应以 docs/openapi.json 为准。",
  },
  benchmarks: {
    title: "实测数据：日期、条件、来源",
    lede: "没有搜索量、没有成功率承诺。每个数字都能追到一次真实运行；过盾路径的限制与失败样本同样列出。",
    methodTitle: "方法",
    method: [
      "同站 A/B：同一目标、同一时间窗，比较 cfsolve / Camoufox / pydoll 的耗时。",
      "缓存热路径：离线压测，Go 客户端直接回放，不启动 Python。",
      "route=auto：真机 example.com，无盾站直接放行。",
      "所有数字来自本机真实运行；日期与来源在表格里。",
    ],
    limitationsTitle: "这些数字不代表什么",
    limitations: [
      "不代表所有站点都能过：可用性站点相关，managed challenge 回放仍有失败样本。",
      "不代表任意网络都成立：clearance 绑定出口 IP，代理质量会改变结果。",
      "不代表长期稳定：CF 会轮换挑战脚本，2026-11-03 的新脚本仍有 stage2 卡点。",
    ],
    tableTitle: "数据表",
    chartTitle: "延迟对比",
  },
  docs: {
    title: "文档入口",
    lede: "本地自建求解器从这里开始：站内只做入口；完整 API、字段、错误码在仓库 docs/ 与 openapi.json。",
    quickstart: [
      ".\\run.ps1 start  # 首次启动自动生成 token 并写入 ./.env",
      "curl http://127.0.0.1:8878/health  # 期望 state=ready",
      "python run.py e2e  # 真进程端到端验收（离线）；--skip-browser 跳过浏览器段",
    ],
    endpointsTitle: "端点",
    endpoints: [
      {
        path: "POST /solve",
        body: "求解；want=clearance / turnstile；route=auto 自动探测。",
      },
      { path: "GET /detect", body: "只探测防护类型，不求解。" },
      {
        path: "GET /health",
        body: "状态、缓存、研究资产；带 token 时含更多字段。",
      },
      { path: "GET /status", body: "在途请求与最近事件；需要 token。" },
      { path: "GET /logs", body: "审计 JSONL 尾部；需要 --audit-log。" },
      { path: "GET /stats", body: "计数与延迟。" },
      { path: "GET /metrics", body: "Prometheus 文本格式。" },
      { path: "GET /console", body: "只读控制台；带 token。" },
    ],
    linksTitle: "仓库里的完整文档",
    links: [
      {
        label: "docs/API.md",
        href: "https://github.com/lza6/CF-Bypass-Research/blob/master/docs/API.md",
      },
      {
        label: "docs/openapi.json",
        href: "https://github.com/lza6/CF-Bypass-Research/blob/master/docs/openapi.json",
      },
      {
        label: "README.md",
        href: "https://github.com/lza6/CF-Bypass-Research",
      },
    ],
  },
  security: {
    title: "安全与授权使用",
    lede: "这是一个安全研究工具，不是“帮你未授权访问”的服务。边界写在这里，使用前先读。",
    sections: [
      {
        title: "授权边界",
        body: "仅用于你拥有或获得明确授权系统上的安全测试；遵守目标站点条款与当地法律。项目不提供目标清单、不提供批量扫描入口、不提供绕过付费墙或访问控制的教程。",
      },
      {
        title: "数据处理",
        body: "公开站是静态站：无账号、无 cookie、无表单、无第三方分析。主题偏好只写 localStorage。求解服务本身的数据处理见仓库 docs/API.md。",
      },
      {
        title: "披露",
        body: "安全问题请通过 GitHub Issues 或仓库公开的联系方式报告；不要附带真实凭证、目标数据或未脱敏日志。",
      },
      {
        title: "非关联声明",
        body: "本项目与 Cloudflare, Inc. 无关联。Cloudflare 是 Cloudflare, Inc. 的商标，仅作描述性使用。",
      },
      {
        title: "风险",
        body: "CF 会轮换挑战脚本；clearance 绑定出口 IP；managed challenge 回放仍有失败样本。任何“成功率”都必须带日期、条件与来源。",
      },
    ],
  },
  changelog: {
    title: "版本记录",
    lede: "本更新日志只列 CF 求解器的能力变化，不列营销数字。完整变更见仓库 CHANGELOG.md。",
    items: [
      {
        version: "6.12.0",
        date: "2027-01-01",
        body: "FlareSolverr /v1 兼容层新增 request.post：postData（urlencoded 字符串）在求解后一次性回放时按 application/x-www-form-urlencoded 原样作请求体发出，solution.response 为 POST 落地页（Prowlarr 的 POST 型索引器可用）；重定向按浏览器语义——301/302/303 改 GET 丢 body，307/308 保方法保 body；returnOnlyCookies 时 POST 仍会真的发出（只省 response/headers）。复审 r1 FAIL → r2 FAIL → r3 PASS 收口。",
      },
      {
        version: "6.11.0",
        date: "2027-01-01",
        body: "站点换新视觉「信号仪表 Signal Instrument」：暗/亮双主题 OKLCH 13 色 token 换血（primary 改 amber、secondary 改 cyan，圆角 14/10/6），WebGL 场景色板对齐。新增 BenchTabs（ARIA tabs、useIsPresent 退出、motion 15.1.0 懒加载——motion chunk 不进首访 script 集，无 JS 回退静态图）与 Related 内链（5 子页 ×3）。基准图延迟条按最慢值线性归一、规模条 log10；keywords 25 行 + 渲染页锚点门禁、sitemap x-default。复审 r1→r9 清零 P0/P1。",
      },
      {
        version: "6.10.2",
        date: "2026-12-30",
        body: "修 FlareSolverr /v1：request.get + returnOnlyCookies:true 对无盾站点（无 proxy 时）不再进求解（此前会跑满 maxTimeout 后回 500），无 proxy 时先探测、无盾直接回空页面信封。新增 scripts/e2e_flare_v1.py（/v1 真进程 E2E 18 项，补 e2e_local/realcalls/smoke 均不打 /v1 的盲区）；发布后深度复核（人眼逐图审 + GitHub Pages/CDN 与账号级设置实测）。",
      },
      {
        version: "6.10.1",
        date: "2026-12-30",
        body: "FlareSolverr /v1 兼容层复审收口：HTTPS 直连回放把对端 IP 校验前置到 TLS 握手前；returnOnlyCookies 严格布尔；隐式空会话失败回滚（显式 create、带 proxy、并发在途的不删）+ 满员 LRU 淘汰无代理空闲会话；cookie 按 RFC 6265 合并删除（Max-Age<=0 / 过期 Expires）；回放 HTTPError 体超时与逐跳重定向 deadline 收敛为超时信封；未预期异常统一固定 Internal error。新增 gocfsolve 选项式 TLS 指纹回放客户端（firefox 档，不入默认路径）与 scripts/bp21_tls_ab.py 同出口 A/B 编排；scripts/loadtest.py 新增 flare 模式压测基线（假求解后端离线基线）。Python 用例 1510。",
      },
      {
        version: "6.10.0",
        date: "2026-12-28",
        body: "新增 FlareSolverr 服务端兼容层 POST /v1：sessions.create/list/destroy 与 request.get（一次性回放取页面填 solution.response，不落盘不缓存；request.post 与 screenshot 显式不支持；信封与超时文案对齐 FlareSolverr；--flaresolverr-token 提供独立鉴权头）；Prowlarr 3.2.1 真机冒烟通过。修复 pydoll 导航超时单位错（毫秒值传给以秒计的 go_to，35s 默认预算实为 35000 秒）。CI 12 处 action 钉 40 位 commit SHA；覆盖率策略登记 flaresolverr_compat（min 90）。验收：pytest 1503 项（1495 passed / 8 skipped）/ E2E 40 / 真实调用 46 / UI 70 / 独立复审 PASS。",
      },
      {
        version: "6.9.1",
        date: "2026-12-17",
        body: "pydoll 后端导航等待扣除 COOKIE_GRACE（默认 timeout=45 时保留 10s 晚到 cookie 宽限）；SolverClient 把读超时/连接重置收敛为 SolverClientError，MCP cf://health 资源据此回结构化 error，其余异常仍按协议层内部错误冒泡；401/404/405 错误体补齐 retryable，405 走 request_id 贯穿；stealth_check 支持 --egress-id；站点修正：撤回 udemy 回放失败旧结论、首页「查看 API 文档」改链 /docs/#api、默认窗口改为 25 分钟（1500s 上限）、check-env 拦截空 SITE_BASE_PATH + 带路径 URL、快速开始注释与 404 viewport 对齐。验收：pytest 1466 项（1457 passed / 9 skipped）/ E2E 40 / 真实调用 46 / UI 70 / 独立复审 PASS。",
      },
      {
        version: "6.9.0",
        date: "2026-12-17",
        body: "新增 stealth 自检脚本（移植 cap detectAutomation：8 项 gating + native_tamper 风险标记，真实 Camoufox 探针）与 MCP cf://health 资源；修复 pydoll 后端在 Turnstile 上下文返回后立即读 cookie 导致漏掉约 3s 后落地的 cf_clearance（改为有界轮询，受 timeout 封顶）。研究结论：屏幕偏移 A/B 两臂均通过不采纳补丁；detect 三条候选信号 25 站零阳性不写代码。验收：pytest 1462 项（1453 passed / 9 skipped）/ 覆盖率 91.07% / E2E 40 / 真实调用 46 / UI 70 / 独立复审 PASS。",
      },
      {
        version: "6.8.2",
        date: "2026-12-14",
        body: "安全与契约：万盾三条分发入口（/solve 显式 want、route=auto 自动分发、YesCaptcha /createTask 嫁接分支）统一走同一道 SSRF 守卫，顶层 URL 与 post_fetch/verify_url/page_url 子 URL 一律校验；turnstile_x 接线 real_page 与 verify_url+verify_payload，hcaptcha 接线 real_page；pre_actions/post_fetch/verify_payload 形状错误、arkose 缺 url 统一 400。站点：语言切换按 usePathname 归一 basePath，静态扫描之外补水合后真实点击回归。验收：pytest 1440 项 / 覆盖率 91% / Go -race / UI 70 / 真实调用 46 / E2E 40 / 正式 claude -p 分域复审 PASS，四类验收证据在 HEAD 重跑。",
      },
      {
        version: "6.8.1",
        date: "2026-12-13",
        body: "工程与验收：run.py review|accept 新增 --review-base，复审可针对 tag..HEAD 的已提交 diff（此前提交后工作树为空，只能得到 NOT-REVIEWED，发版后无法复裁）；真浏览器探针新增 --headed 验证有头点击坐标；v6.8.0 代码补跑 UI 70 / 真实调用 46 / E2E 40 / 独立复审，证据登记到状态源。",
      },
      {
        version: "6.8.0",
        date: "2026-12-13",
        body: 'Turnstile 交互式 widget（"Verify you are human"）自动点击：存根页监听 widget 的 interactiveBegin 并写 DOM 标记，token 未出且 widget 要人时点复选框（最多 2 次、间隔 4.5s，点不出来退回纯等待）；官方测试 key 真浏览器 E2E 4/4（5.25–10.47s），恒通过 key 无回归；同步修正 camoufox 隔离世界下 window 信号不可读（token 与错误统一走 DOM）。测试 1359 通过（1368 收集），覆盖率 solver 90.97%。',
      },
      {
        version: "6.7.3",
        date: "2026-12-13",
        body: "运维契约增量：429/503 按错误码返回 Retry-After（rate-limited 30 / busy 2 / browser-unavailable 30，not-configured 不可重试不带此头）；listen backlog 5→128，突发不再在 accept 前丢 SYN；run.bat 改 ASCII+CRLF，修复 cmd 旧代码页拆行；Solver.close() 关闭缓存连接，退出前 WAL checkpoint(TRUNCATE)，反复重启不留 -wal/-shm。测试 1357 项。",
      },
      {
        version: "6.7.2",
        date: "2026-12-12",
        body: "复审闭环：verify 拒收时 solved:false（token 仍返回）；cfsolve 错误只看最后一条行首 Error:，panic 不再误判 Blocked、TLS unsupported 归 transport；retryable 语义钉死并去重；迁移层补 SSRF/畸形输入与签名绑定用例；站点修 count-up rAF/数字抖动、复制降级归还焦点、场景映射单一来源、空 stages 崩溃。测试 1357 项，E2E 40/40（真浏览器）、UI 70/70、realcalls 46/46。",
      },
      {
        version: "6.7.1",
        date: "2026-12-12",
        body: "公开站视觉与 SEO 升级：oklch 双主题色板、hero 分层入场与滚动视差、FAQ 高度过渡、metrics 滚动计数、3D 场景灯光重配；万盾嫁接层补齐 turnstile_x 的 real_page/verify_url 与 hcaptcha real_page，post_fetch/verify_url 逐条过 SSRF 守卫；/solve 错误契约新增 retryable（永久失败显式 false）；cfsolve 错误映射补齐 Challenged/Config/Unsupported 等 7 类；测试 1331 项。",
      },
      {
        version: "6.7.0",
        date: "2026-11-30",
        body: "工作树收口：请求级 proxy 改为后端能力矩阵（Camoufox/pydoll/FlareSolverr 显式 invalid-request，不再 500）；win-janitor 恢复引号 PID 解析；geoip 单一开关（默认开，CF_GEOIP=0 关闭）；纯协议部署零后端启动即拒绝、prewarm 走 router、compat 回归钉死；R-1 stealth 默认关闭（A/B 0/2 vs 2/2）；ruff 进 verify 第 15 步并新增 Windows CI；测试 1312 项。",
      },
      {
        version: "6.6.0",
        date: "2026-11-18",
        body: "一致性与可复跑收口：geoip 决策反转收口（SKILL.md/requirements/启动提示与代码对齐，camoufox[geoip] 显式声明）；test_ledger/README 旧数字刷新至 2026-11-18 实测；NOT-REVIEWED 链路与 coverage 豁免机制钉进门禁自测（26 样例）；ruff E/F 全仓清零并接 verify；run-pool.ps1 补 -Headed/-Proxy；万号运维实证（假活判定/窗口治理/票绑出口）进主文档；MOSS 台账手机号脱敏。",
      },
      {
        version: "6.5.1",
        date: "2026-11-18",
        body: "headed 窗口治理：出生即屏外（--window-position）+ Solver 内嵌 300ms 守门线程把浏览器窗口钉在屏外——managed 挑战可见性不受影响、桌面零闪烁；4 条离线单测钉住行为；captchas 覆盖率口径修正（真机实验脚本豁免，floor 回到真实可测面的 29%）。",
      },
      {
        version: "6.5.0",
        date: "2026-11-13",
        body: "门禁可信收口：新增文档命令对账门禁与 cfsolve 装配向导（run.py cfsolve-setup）；故障注入测试与 doctor --gate 并入 verify（14 步）；Go 补 rate-limited 池契约用例；captchas 覆盖率 22.2%→29.2%；CI 红灯修复（pycryptodome）；三份状态文档收敛为一份。",
      },
      {
        version: "6.4.3",
        date: "2026-11-11",
        body: "全量验收复核：Python 1127 用例、68 模块覆盖率门禁、40 项真进程 E2E、站点 22 项浏览器 E2E（新增主题/语言/移动菜单回归）与 Lighthouse 桌面 100×4 全部通过；无产品代码变更。",
      },
      {
        version: "6.4.2",
        date: "2026-11-10",
        body: "站点版本页跟上事实源：/changelog 与 docs/facts.json 同步，content 门禁转绿。",
      },
      {
        version: "6.4.1",
        date: "2026-11-10",
        body: "依赖归位：装了但没登录的 cloakbrowser 不再报 500，改为 503 not-configured + 登录提示；测试数、覆盖率与版本号同步进事实源。",
      },
      {
        version: "6.4.0",
        date: "2026-11-09",
        body: "工程债一轮：/detect 有了审计，HEAD/OPTIONS/405 语义补齐，错误码与 OpenAPI 补上缺失分支，两页前端内核去重。",
      },
      {
        version: "6.3.2",
        date: "2026-11-08",
        body: "独立审查修复：3D 场景指针视差与静止停帧、移动端控件遮挡、站点版本与测试数同步。",
      },
      {
        version: "6.3.0",
        date: "2026-11-05",
        body: "出口 IP 实测校验、审计日志可看、真机流量录制、出口进 UI。",
      },
      {
        version: "6.2.2",
        date: "2026-11-05",
        body: "看门狗：worker 卡死判定 wedged，进程以 75 退出，supervisor 拉起干净进程。",
      },
      {
        version: "6.2.0",
        date: "2026-11-05",
        body: "YesCaptcha 兼容层 19 种 task type + 生态错误码词表；主链路 7 种 + 嫁接层 12 种。",
      },
    ],
  },
  styleguide: {
    title: "内部样式指南",
    lede: "色板、字号、按钮、焦点态、深/浅主题。此页不索引。",
    paletteTitle: "色板",
    typeTitle: "排版",
    componentsTitle: "组件",
  },
  footer: {
    disclaimer:
      "仅用于安全研究与授权测试；使用者需遵守目标站点条款与当地法律。",
    trademark:
      "与 Cloudflare, Inc. 无关联。Cloudflare 是 Cloudflare, Inc. 的商标。",
    updated: "最后更新",
    license: "MIT License",
  },
};

const en: Dict = {
  locale: "en",
  htmlLang: "en",
  meta: {
    home: {
      title: "Cloudflare Bypass — CF Solver | <3ms cached replay",
      description:
        "Cloudflare challenge solver: solve once, replay for 25 min (1500s cap); p99 2.93ms cached. cf_clearance, Turnstile, route=auto. Authorized testing only.",
    },
    how: {
      title: "How it works — CF Solver | Detect, solve, token, replay",
      description:
        "From 34-vendor detection to the cfsolve / pydoll / Camoufox / FlareSolverr chain, then cf_clearance and same-UA replay. Failure modes and limits.",
    },
    benchmarks: {
      title: "Benchmarks — CF Solver | Dated and conditioned",
      description:
        "Same-site A/B 18.43s, cached hot path p99 2.93ms, no-shield pass 0.55s. All numbers come from real local runs, with date, conditions, source, and known limits.",
    },
    docs: {
      title: "Docs — CF Solver | Quickstart and API",
      description:
        "Local start, /solve, /detect, /health, /status, /logs, /stats, /metrics entry points; Go, Python, and curl examples; full API links to the repository docs.",
    },
    security: {
      title: "Security and authorized use — CF Solver",
      description:
        "For security research and authorized testing only. Authorization boundaries, data handling, disclosure, non-affiliation, and disclaimer.",
    },
    changelog: {
      title: "Changelog — CF Solver | 6.12.0",
      description:
        "6.12.0: FlareSolverr /v1 compat layer gains request.post — urlencoded POST replay, 307/308 method-preserving redirects, returnOnlyCookies still sends the POST.",
    },
  },
  nav: {
    home: "Home",
    how: "How it works",
    benchmarks: "Benchmarks",
    docs: "Docs",
    security: "Security",
    changelog: "Changelog",
    language: "中文",
    theme: "Toggle theme",
    github: "GitHub",
    menu: "Open menu",
  },
  home: {
    h1Accent: "Cloudflare bypass",
    h1Rest: ": turn challenges into replayable clearance",
    lede: "Solve once, replay for 25 minutes with the same cookie + UA pair (1500s default cap); p99 2.93ms on the cached hot path. Pure-protocol cfsolve first, then pydoll / Camoufox / FlareSolverr.",
    ctaPrimary: "Run it locally",
    ctaSecondary: "API docs",
    stageCurrent: "Current node: ",
    stageHint: "Static demo: text matches /how-it-works; no live data.",
    metrics: [
      {
        benchmarkId: "solve.cfsolve.same-site",
        label: "Fastest same-site A/B",
      },
      { benchmarkId: "replay.cached.p99", label: "Cached hot-path p99" },
      { benchmarkId: "route.auto.no-shield", label: "No-shield pass" },
    ],
    capabilitiesTitle: "What it solves",
    capabilities: [
      {
        title: "Solve once, replay for 25 minutes",
        body: "cf_clearance is bound to domain + egress IP + UA. The service stores that pair; replay no longer starts a browser, and the hot path has zero Python.",
      },
      {
        title: "route=auto does not wait blindly",
        body: "34-vendor detection: no shield passes directly, unsupported targets are rejected, and known shields are dispatched to the right backend.",
      },
      {
        title: "Shared multi-process cache",
        body: "A single SQLite/WAL cache is shared across processes; failure eviction is 2s and return is 28s; a 403 heals with one re-solve.",
      },
    ],
    pipelineTitle: "A real fallback chain",
    pipelineLede:
      "Not a topology graph — the actual call order. Every node maps to a field in /docs; hover or focus to read the note.",
    stages: [
      {
        name: "Domain",
        body: "Target domain and URL; call /detect first to see whether a shield exists.",
      },
      {
        name: "Detect",
        body: "34 vendor signatures; no-shield sites pass, unknown targets are rejected.",
      },
      {
        name: "cfsolve",
        body: "Rust pure protocol: JS VM + recorded environment replay, no browser process.",
      },
      {
        name: "pydoll",
        body: "CDP straight to Chrome, no WebDriver; the first browser layer when pure protocol does not fit.",
      },
      {
        name: "Camoufox",
        body: "Firefox with C++-level fingerprint changes; the cost is slow startup and high memory.",
      },
      {
        name: "FlareSolverr",
        body: "Last-resort fallback; keeps ecosystem compatibility.",
      },
      {
        name: "Token",
        body: "cf_clearance + UA returned as a pair; bound to the egress IP.",
      },
      {
        name: "Replay",
        body: "Same UA, same cookie, same egress IP; a cache hit replays directly.",
      },
    ],
    sceneTitle: "Put the pipeline in space",
    sceneLede:
      "This is a decorative 3D scene; the real information is in the text list beside it. Without WebGL, on low-end devices, or under reduced-motion, it falls back to a static image.",
    dataTitle: "Measured data at a glance",
    dataLede:
      "Four key numbers, each with its date, conditions, and source; the full method and known limits live on the benchmarks page.",
    dataCta: "See all benchmarks",
    limitationsTitle: "Known limits (must read)",
    limitations: [
      "Managed challenge replay is site-dependent: on 2026-11-04 a successful udemy replay was misclassified as a challenge page (whole-body substring false positive; the predicate was fixed in v5.0.2) — after the fix the replay measured 200 / 306,752B. This release still does not claim every managed challenge replays.",
      "The 2026-11-03 challenge script: deobfuscation and the 46-field payload are through, but stage2 response analysis has not converged; the fallback chain drops to Camoufox.",
      "Clearance is bound to the egress IP: a mismatch between the registered and measured proxy IP is a silent 403. Verify with /detect and an egress check first.",
      "Availability is site-dependent: steamdb / udemy / quora do not challenge the current persona, and glassdoor.com fails on a country redirect.",
    ],
    faqTitle: "FAQ",
    faqs: [
      {
        q: "Why does pure protocol work — or not?",
        a: "Fabricating an environment on the spot does not work: Cloudflare checks environment authenticity, and 12 of 22 capabilities are missing. Replaying a recorded real-browser environment does: cfsolve is 18.43s in the same-site A/B, faster than Camoufox at 19.56s.",
      },
      {
        q: "How is this different from FlareSolverr?",
        a: "FlareSolverr is a browser fallback. This project is pure-protocol first, falls back to a browser only on failure, and makes cache + replay the main path; the hot path does not involve Python.",
      },
      {
        q: "Do I need a browser?",
        a: "--pure-only is a 72MB mode with no browser process. Other modes start the fallback chain and only launch a browser when pure protocol fails.",
      },
      {
        q: "How long is the cache?",
        a: "A 25-minute window by default (--ttl 1500s cap; the cookie's own expires wins when shorter); --prewarm renews before expiry and moves the expensive work out of the request path.",
      },
      {
        q: "What happens on failure?",
        a: "A 403 heals with one re-solve; if that still fails, the fallback chain switches backends. Every attempt is recorded in the /health attempts trace.",
      },
      {
        q: "How long does cf_clearance last?",
        a: "A 25-minute window by default (--ttl 1500s cap; the cookie's own expires wins when shorter), bound to the cookie + UA + the egress IP that solved it. Replay stays on the cache hot path (p99 2.93ms) without starting a browser; --prewarm or the next request re-solves after expiry.",
      },
      {
        q: "How is a Turnstile token different from cf_clearance?",
        a: "A Turnstile token is issued per sitekey context for a single form submission; cf_clearance is a site-wide clearance cookie. The solver path is chosen per challenge class; measurements are in /benchmarks.",
      },
      {
        q: "Is this a scraping API alternative like ScraperAPI?",
        a: "Not the same layer: hosted scraping APIs fetch pages for you and bill per call; this is a local solver where egress, cache, and caller stay with you. The comparison is the solve chain and replay, measured in /benchmarks.",
      },
    ],
    codeTitle: "Run it locally",
    codeLede:
      "These are local calls, not an online demo. The public site holds no solver credentials and offers no online solve entry.",
    ctaTitle: "Read the evidence, then decide whether to run it",
    ctaBody:
      "Benchmarks, failure modes, and the API contract live in the repository. This site is an entry point, not a second source of truth.",
  },
  how: {
    title: "How it works: detect → solve → token → replay",
    lede: "Every step maps to code and a real run in the repository. This page gives the bypass chain and the failure modes, not marketing copy.",
    sections: [
      {
        title: "1. Detect: is there a shield?",
        body: "34 vendor signatures; a no-shield site passes in 0.55s with 0 solves. Recognized shields are dispatched to the right backend; unsupported targets are rejected instead of waiting 45s.",
      },
      {
        title: "2. Solve: pure protocol first",
        body: "cfsolve replays a recorded environment in a JS VM: 18.43s in the same-site A/B, faster than Camoufox at 19.56s. Only on failure does it fall back to pydoll → Camoufox → FlareSolverr.",
      },
      {
        title: "3. Token: cf_clearance + UA as a pair",
        body: "cf_clearance is bound to domain + egress IP + UA. The service stores the cookie + UA pair; UA is not part of the cache key, but is used for replay. Measured at 463B.",
      },
      {
        title: "4. Replay: same UA, same cookie, same egress",
        body: "A cache hit has zero Python on the hot path: 5589 QPS / p99 2.93ms / 0 errors. Replay returns 200 in 1.3–1.7s; a second call is cached=true.",
      },
      {
        title: "5. Failure modes: written down, not hidden",
        body: "Managed challenge replay is site-dependent (the 2026-11-04 udemy replay was misclassified; fixed in v5.0.2, measured 200 / 306,752B after the fix); the new script stage2 has not converged; an egress IP mismatch is a silent 403; availability is site-dependent.",
      },
      {
        title:
          "6. Detection surface and alternatives: do not fight the fingerprint",
        body: "Cloudflare bot management does not judge the IP alone: CDP-driven headless stacks (puppeteer, nodriver, playwright) are often flagged as automation and get a 403. The pure-HTTP path aligns curl_cffi's JA3 fingerprint with a recorded snapshot, with Camoufox as the real-browser fallback. So call /detect first, read the shield class and its evidence, then pick the path.",
      },
    ],
    codeTitle: "Three minimal calls",
    codeLede:
      "curl, Go, and Python are all local calls; parameters and responses follow docs/openapi.json.",
  },
  benchmarks: {
    title: "Benchmarks: date, conditions, source",
    lede: "No search volume, no success-rate promises. Every benchmark number traces to a real run; limits and failure samples are listed too.",
    methodTitle: "Method",
    method: [
      "Same-site A/B: same target, same window, comparing cfsolve / Camoufox / pydoll.",
      "Cached hot path: offline load test, Go client replays directly without Python.",
      "route=auto: real example.com, a no-shield site passes directly.",
      "All numbers come from real local runs; date and source are in the table.",
    ],
    limitationsTitle: "What these numbers do not mean",
    limitations: [
      "They do not mean every site passes: availability is site-dependent, and managed challenge replay still has failures.",
      "They do not hold on any network: clearance is bound to the egress IP, and proxy quality changes the result.",
      "They are not permanent: Cloudflare rotates challenge scripts, and the 2026-11-03 script still has a stage2 blocker.",
    ],
    tableTitle: "Data table",
    chartTitle: "Latency comparison",
  },
  docs: {
    title: "Docs entry",
    lede: "Start a self-hosted solver here: this site is an entry point only; the full API, fields, and error codes live in the repository docs/ and openapi.json.",
    quickstart: [
      ".\\run.ps1 start  # first start generates a token and writes ./.env",
      "curl http://127.0.0.1:8878/health  # expect state=ready",
      "python run.py e2e  # real-process end-to-end acceptance (offline); --skip-browser skips the browser leg",
    ],
    endpointsTitle: "Endpoints",
    endpoints: [
      {
        path: "POST /solve",
        body: "Solve; want=clearance / turnstile; route=auto detects automatically.",
      },
      { path: "GET /detect", body: "Detect the shield type only; no solve." },
      {
        path: "GET /health",
        body: "State, cache, research assets; more fields with a token.",
      },
      {
        path: "GET /status",
        body: "In-flight requests and recent events; requires a token.",
      },
      { path: "GET /logs", body: "Audit JSONL tail; requires --audit-log." },
      { path: "GET /stats", body: "Counters and latency." },
      { path: "GET /metrics", body: "Prometheus text format." },
      { path: "GET /console", body: "Read-only console; requires a token." },
    ],
    linksTitle: "Full docs in the repository",
    links: [
      {
        label: "docs/API.md",
        href: "https://github.com/lza6/CF-Bypass-Research/blob/master/docs/API.md",
      },
      {
        label: "docs/openapi.json",
        href: "https://github.com/lza6/CF-Bypass-Research/blob/master/docs/openapi.json",
      },
      {
        label: "README.md",
        href: "https://github.com/lza6/CF-Bypass-Research",
      },
    ],
  },
  security: {
    title: "Security and authorized use",
    lede: "This is a security research tool, not a service that helps you access systems without authorization. Read the authorization scope before use.",
    sections: [
      {
        title: "Authorization boundary",
        body: "Use it only on systems you own or have explicit authorization to test; follow the target site terms and local law. The project provides no target list, no batch-scan entry, and no tutorial for bypassing paywalls or access controls.",
      },
      {
        title: "Data handling",
        body: "The public site is static: no accounts, no cookies, no forms, no third-party analytics. The theme preference is written to localStorage only. Solver data handling is documented in docs/API.md.",
      },
      {
        title: "Disclosure",
        body: "Report security issues through GitHub Issues or the public repository contact. Do not attach real credentials, target data, or unredacted logs.",
      },
      {
        title: "Non-affiliation",
        body: "This project is not affiliated with Cloudflare, Inc. Cloudflare is a trademark of Cloudflare, Inc., used descriptively only.",
      },
      {
        title: "Risk",
        body: "Cloudflare rotates challenge scripts; clearance is bound to the egress IP; managed challenge replay still has failures. Any success rate must carry a date, conditions, and a source.",
      },
    ],
  },
  changelog: {
    title: "Changelog",
    lede: "Capability changes only, not marketing numbers. The full history is in CHANGELOG.md.",
    items: [
      {
        version: "6.12.0",
        date: "2027-01-01",
        body: "FlareSolverr /v1 compat layer now supports request.post: postData (urlencoded string) is replayed verbatim as the POST body after solving, with solution.response as the POST landing page (unblocks Prowlarr's POST indexers); redirects follow browser semantics — 301/302/303 switch to GET, 307/308 keep method and body; with returnOnlyCookies the POST is still sent (only response/headers omitted). Review r1 FAIL → r2 FAIL → r3 PASS.",
      },
      {
        version: "6.11.0",
        date: "2027-01-01",
        body: "New Signal Instrument site look: dual-theme OKLCH palette (amber primary, cyan secondary, radius 14/10/6), WebGL scenes recoloured. Adds BenchTabs (ARIA tabs, useIsPresent exit, motion 15.1.0 lazy-loaded — the motion chunk stays out of the first-load script set; static fallback without JS) and Related links (5 subpages ×3). Latency bars normalised to the slowest value, scale bars log10; 25 keyword rows with a rendered-page anchor gate, sitemap x-default. Review rounds r1→r9 closed with zero P0/P1.",
      },
      {
        version: "6.10.2",
        date: "2026-12-30",
        body: "Fixes FlareSolverr /v1: request.get with returnOnlyCookies:true no longer enters solving on unprotected sites (it used to run the full maxTimeout and return 500); with no proxy the target is probed first and unprotected sites get an empty-page envelope without solving. Adds scripts/e2e_flare_v1.py (18 real-process /v1 E2E checks, closing the gap that e2e_local/realcalls/smoke never hit /v1) and a post-release deep review (human-eye screenshot review + GitHub Pages/CDN and account-level settings measured).",
      },
      {
        version: "6.10.1",
        date: "2026-12-30",
        body: "FlareSolverr /v1 review hardening: HTTPS direct replay checks the connected peer before the TLS handshake; returnOnlyCookies is strictly boolean; failed implicit empty sessions roll back (explicit, proxied and in-flight sessions kept) and idle proxy-less sessions are LRU-evicted; RFC 6265 cookie merge and deletion (Max-Age<=0 / expired Expires); replay HTTPError body timeouts and per-hop redirect deadlines map to the timeout envelope; unexpected errors use the fixed Internal error message. Adds an opt-in gocfsolve TLS fingerprint replay client (firefox profile, not in the default path), scripts/bp21_tls_ab.py same-egress A/B harness, and a flare-mode loadtest baseline (fake solver backend, offline). Python tests 1510.",
      },
      {
        version: "6.10.0",
        date: "2026-12-28",
        body: "Added the FlareSolverr server-side compat layer POST /v1: sessions.create/list/destroy and request.get (one-shot replay fills solution.response, never persisted or cached; request.post and screenshot are explicitly unsupported; envelopes and timeout wording match FlareSolverr; --flaresolverr-token adds a separate auth header); Prowlarr 3.2.1 real-machine smoke passed. Fixed the pydoll navigation timeout unit bug (a millisecond value passed to the seconds-based go_to, turning the 35s default budget into 35000 seconds). Pinned 12 CI action references to 40-char commit SHAs; registered flaresolverr_compat in the coverage policy (min 90). Acceptance: 1503 pytest cases (1495 passed / 8 skipped) / E2E 40 / real calls 46 / UI 70 / independent review PASS.",
      },
      {
        version: "6.9.1",
        date: "2026-12-17",
        body: "pydoll reserves COOKIE_GRACE out of the navigation wait (10s of late-cookie grace preserved at the default timeout=45); SolverClient wraps read timeouts/connection resets as SolverClientError so the MCP cf://health resource returns a structured error while unexpected exceptions still bubble to the protocol loop; 401/404/405 bodies now carry retryable and 405 is covered by request_id; stealth_check gains --egress-id; site fixes: retracted udemy replay-failure claim corrected, the home 'API docs' CTA now targets /docs/#api, the default window is stated as 25 minutes (1500s cap), check-env rejects a path URL with an empty SITE_BASE_PATH, quickstart comment and 404 viewport aligned. Acceptance: 1466 pytest cases (1457 passed / 9 skipped) / E2E 40 / real calls 46 / UI 70 / independent review PASS.",
      },
      {
        version: "6.9.0",
        date: "2026-12-17",
        body: "Added the stealth self-check script (port of cap detectAutomation: 8 gating checks plus a native_tamper risk flag, real Camoufox probe) and the MCP cf://health resource; fixed the pydoll backend reading cookies right after the Turnstile context returned, which missed the cf_clearance that lands about 3s later (bounded polling, capped by the caller timeout). Findings: the screen-offset A/B passed in both arms so the patch was not adopted; the three candidate detect signals had zero positives across 25 real sites so detect.py is unchanged. Acceptance: 1462 pytest cases (1453 passed / 9 skipped) / 91.07% coverage / E2E 40 / real calls 46 / UI 70 / independent review PASS.",
      },
      {
        version: "6.8.2",
        date: "2026-12-14",
        body: "Security and contract: one SSRF guard now covers all three multicaptcha dispatch entries (/solve explicit want, route=auto auto-dispatch, YesCaptcha /createTask graft branch), including the top-level URL and post_fetch/verify_url/page_url sub-URLs; turnstile_x wires real_page and verify_url+verify_payload, hcaptcha wires real_page; malformed pre_actions/post_fetch/verify_payload and arkose without url return 400. Site: the language toggle normalizes basePath from usePathname, with a hydrated click regression beyond the static scan. Acceptance: 1440 pytest cases / 91% coverage / Go -race / UI 70 / real calls 46 / E2E 40 / formal per-domain claude -p review PASS, all four tracks rerun on HEAD.",
      },
      {
        version: "6.8.1",
        date: "2026-12-13",
        body: "Engineering and acceptance: run.py review|accept gains --review-base so a review can target the committed tag..HEAD diff (after committing, the working tree is empty and the old flow could only return NOT-REVIEWED, blocking post-release re-adjudication); the real-browser probe gains --headed for headed click coordinates; v6.8.0 code was re-accepted with UI 70, real calls 46, E2E 40 and an independent review, recorded in the state source.",
      },
      {
        version: "6.8.0",
        date: "2026-12-13",
        body: 'Interactive Turnstile widgets ("Verify you are human"): the stub page listens for interactiveBegin and writes a DOM flag; when no token is present and the widget asks for interaction the checkbox is clicked (at most twice, 4.5s apart, then passive waiting). Real-browser E2E with official test keys: 4/4 on the forced-interactive key (5.25-10.47s), no regression on the always-pass key. Signal reads moved to the DOM because evaluate runs in an isolated world under camoufox. 1359 passed of 1368 tests; solver coverage 90.97%.',
      },
      {
        version: "6.7.3",
        date: "2026-12-13",
        body: "Ops contract increments: 429/503 now carry Retry-After seconds by error code (rate-limited 30 / busy 2 / browser-unavailable 30; not-configured is non-retryable and sets no header); listen backlog raised from 5 to 128 so bursts no longer lose SYNs before accept; run.bat rewritten to ASCII+CRLF so legacy cmd code pages no longer split lines; Solver.close() now closes the cache and runs WAL checkpoint(TRUNCATE) on exit, so restarts leave no -wal/-shm behind. 1357 tests.",
      },
      {
        version: "6.7.2",
        date: "2026-12-12",
        body: "Review closeout: verify rejection now reports solved:false (token still returned); cfsolve errors match only the last Error: line, so panics are not misread as Blocked and TLS 'unsupported protocol' maps to transport; retryable semantics pinned and deduplicated; gateway SSRF/malformed-input and signature-binding tests added; site fixes for count-up rAF and value jitter, copy-fallback focus restore, single-source scene mapping, empty stages. 1357 tests, E2E 40/40 with a real browser, UI 70/70, realcalls 46/46.",
      },
      {
        version: "6.7.1",
        date: "2026-12-12",
        body: "Public site visual and SEO upgrade: oklch dual-theme palette, staged hero entrance and scroll parallax, FAQ height transition, animated metrics, 3D scene lighting; gateway layer now wires turnstile_x real_page/verify_url and hcaptcha real_page, with per-URL SSRF guard on post_fetch/verify_url; /solve error contract gains retryable (permanent failures set false); cfsolve error mapping covers all seven classes; 1331 tests.",
      },
      {
        version: "6.7.0",
        date: "2026-11-30",
        body: "Working-tree closeout: request-level proxy now a backend capability matrix (Camoufox/pydoll/FlareSolverr explicitly return invalid-request instead of 500); janitor quoted-PID parsing restored; single geoip switch (default on, CF_GEOIP=0 disables); pure-protocol deploy refuses zero backends at startup, prewarm routes through the router, compat path pinned; R-1 stealth off by default (A/B 0/2 vs 2/2); ruff wired into verify as step 15 plus a Windows CI job; 1312 tests.",
      },
      {
        version: "6.6.0",
        date: "2026-11-18",
        body: "Consistency and reproducibility closeout: geoip decision reversal reconciled across SKILL.md/requirements/startup log (camoufox[geoip] declared); stale numbers in test_ledger/README refreshed to 2026-11-18 measurements; NOT-REVIEWED path and coverage exemptions pinned in gate selftests (26 samples); ruff E/F zeroed repo-wide and wired into verify; run-pool.ps1 gains -Headed/-Proxy; mass-account ops evidence (stale detection/window governance/egress binding) documented; MOSS ledger phone numbers masked.",
      },
      {
        version: "6.5.1",
        date: "2026-11-18",
        body: "Headed-window hygiene: windows are born off-screen (--window-position) and a 300ms janitor thread pins them off-screen — managed-challenge visibility unaffected, zero desktop flicker; 4 offline unit tests; captchas coverage accounting fixed (real-machine experiment scripts exempted, floor back to 29% on the testable surface).",
      },
      {
        version: "6.5.0",
        date: "2026-11-13",
        body: "Trust-loop close: new doc-commands gate and cfsolve setup wizard (run.py cfsolve-setup); fault-injection tests and doctor --gate join verify (14 steps); Go gains the rate-limited pool contract test; captchas coverage 22.2%->29.2%; CI red light fixed (pycryptodome); three status docs converged into one.",
      },
      {
        version: "6.4.3",
        date: "2026-11-11",
        body: "Full acceptance re-run: 1127 Python tests, 68 coverage gates, 40 process E2E, 22 site browser E2E and desktop Lighthouse 100 on both locales. No product code changed.",
      },
      {
        version: "6.4.2",
        date: "2026-11-10",
        body: "The site changelog now tracks the facts file, so the content gate that went red on 6.4.1 is green.",
      },
      {
        version: "6.4.1",
        date: "2026-11-10",
        body: "Dependency fix: cloakbrowser installed without a license now returns 503 not-configured with a login hint instead of a 500; test counts, coverage and version stay in one facts file.",
      },
      {
        version: "6.4.0",
        date: "2026-11-09",
        body: "Engineering-debt round: /detect is audited, HEAD/OPTIONS/405 semantics are complete, error codes and OpenAPI gained the missing branches, and the two pages share one front-end core.",
      },
      {
        version: "6.3.2",
        date: "2026-11-08",
        body: "Review fixes: pointer parallax and idle stop in the 3D scene, mobile control overlap, site version and test-count sync.",
      },
      {
        version: "6.3.0",
        date: "2026-11-05",
        body: "Egress IP verification, readable audit logs, real traffic capture, egress in the UI.",
      },
      {
        version: "6.2.2",
        date: "2026-11-05",
        body: "Watchdog: a wedged worker exits with code 75 and the supervisor starts a clean process.",
      },
      {
        version: "6.2.0",
        date: "2026-11-05",
        body: "YesCaptcha compatibility for 19 task types + ecosystem error codes; 7 main-chain and 12 grafted types.",
      },
    ],
  },
  styleguide: {
    title: "Internal styleguide",
    lede: "Palette, type, buttons, focus states, dark/light themes. This page is not indexed.",
    paletteTitle: "Palette",
    typeTitle: "Typography",
    componentsTitle: "Components",
  },
  footer: {
    disclaimer:
      "For security research and authorized testing only; follow the target site terms and local law.",
    trademark:
      "Not affiliated with Cloudflare, Inc. Cloudflare is a trademark of Cloudflare, Inc.",
    updated: "Last updated",
    license: "MIT License",
  },
};

export const DICT: Record<Locale, Dict> = { zh, en };
