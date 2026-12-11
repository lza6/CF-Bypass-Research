# 部署公开站（site/ 静态导出）到 GitHub Pages 项目页。
# 前置：仓库已在 Pages 设置中指向 gh-pages 分支（首次需 gh api 创建）。
# 回滚：对 gh-pages 分支 revert 上一次 deploy commit，或 checkout 旧提交强推前先询问。
param(
  [string]$SiteUrl = 'https://lza6.github.io/CF-Bypass-Research',
  [string]$BasePath = '/CF-Bypass-Research',
  [string]$Remote = 'origin'
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot

# 环境变量只在子进程里生效，结束后恢复调用者会话。
$prevNodeEnv = $env:NODE_ENV
$prevSiteUrl = $env:NEXT_PUBLIC_SITE_URL
$prevBasePath = $env:SITE_BASE_PATH

Push-Location (Join-Path $root 'site')
try {
  $env:NODE_ENV = 'production'
  $env:NEXT_PUBLIC_SITE_URL = $SiteUrl
  $env:SITE_BASE_PATH = $BasePath
  npm run build
  if ($LASTEXITCODE) { throw "build failed ($LASTEXITCODE)" }
  npm run csp
  if ($LASTEXITCODE) { throw "csp failed ($LASTEXITCODE)" }
  npm run verify:csp
  if ($LASTEXITCODE) { throw "verify:csp failed ($LASTEXITCODE)" }
  # GitHub Pages 的 Jekyll 会忽略 _next/：必须带上 .nojekyll
  New-Item -ItemType File -Path 'out/.nojekyll' -Force | Out-Null
} finally {
  Pop-Location
  if ($null -eq $prevNodeEnv) { Remove-Item Env:NODE_ENV -ErrorAction SilentlyContinue } else { $env:NODE_ENV = $prevNodeEnv }
  if ($null -eq $prevSiteUrl) { Remove-Item Env:NEXT_PUBLIC_SITE_URL -ErrorAction SilentlyContinue } else { $env:NEXT_PUBLIC_SITE_URL = $prevSiteUrl }
  if ($null -eq $prevBasePath) { Remove-Item Env:SITE_BASE_PATH -ErrorAction SilentlyContinue } else { $env:SITE_BASE_PATH = $prevBasePath }
}

$sha = (git -C $root rev-parse --short HEAD)
$worktree = Join-Path $env:TEMP ('ghp-' + [guid]::NewGuid().ToString('N').Substring(0, 8))

# 先在本地拿到最新 gh-pages（首次部署时远程分支不存在）。
git -C $root fetch $Remote gh-pages 2>$null
$remoteBranch = (git -C $root rev-parse --verify --quiet "$Remote/gh-pages")
if ($LASTEXITCODE -eq 0 -and $remoteBranch) {
  git -C $root worktree add -B gh-pages $worktree "$Remote/gh-pages"
} else {
  git -C $root worktree add -b gh-pages $worktree
}
if ($LASTEXITCODE) { throw 'cannot create gh-pages worktree' }

try {
  Get-ChildItem $worktree -Force | Where-Object { $_.Name -ne '.git' } | Remove-Item -Recurse -Force
  Copy-Item (Join-Path $root 'site/out/*') $worktree -Recurse -Force
  git -C $worktree add -A
  if ($LASTEXITCODE) { throw 'git add failed' }
  git -C $worktree commit -m "deploy: static export $sha"
  if ($LASTEXITCODE) { throw 'git commit failed' }
  git -C $worktree push $Remote gh-pages
  if ($LASTEXITCODE) { throw 'git push failed' }
} finally {
  git -C $root worktree remove $worktree --force
}

Write-Host "deployed $sha -> gh-pages (Pages URL: $SiteUrl/)"
