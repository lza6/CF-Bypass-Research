# 部署公开站（site/ 静态导出）到 GitHub Pages 项目页。
# 前置：仓库已在 Pages 设置中指向 gh-pages 分支（首次需 gh api 创建）。
# 回滚：对 gh-pages 分支 revert 上一次 deploy commit。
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
# The export is built from the working tree, so an uncommitted site/ change ships
# code that HEAD does not contain: mark it or the deploy SHA lies.
$siteDirty = @(git -C $root status --porcelain -- site).Count -gt 0
if ($siteDirty) { $sha = "$sha-dirty" }
$worktree = Join-Path $env:TEMP ('ghp-' + [guid]::NewGuid().ToString('N').Substring(0, 8))

# 先确认远端 gh-pages 是否存在。fetch 失败 ≠ 分支不存在——把网络/权限错误
# 当成"首次部署"会把全新历史推上去，所以用 ls-remote 分类：0=存在，2=不存在，
# 其他=查询失败，中止。PS5.1 会把原生 stderr 当错误，这两段单独放在 Continue。
$prevEap = $ErrorActionPreference
$ErrorActionPreference = 'Continue'
git -C $root ls-remote --exit-code --heads $Remote gh-pages 2>&1 | Out-Null
$lsRc = $LASTEXITCODE
$ErrorActionPreference = $prevEap
if ($lsRc -eq 0) {
  $ErrorActionPreference = 'Continue'
  git -C $root fetch $Remote gh-pages 2>&1 | Out-Null
  $fetchRc = $LASTEXITCODE
  $ErrorActionPreference = $prevEap
  if ($fetchRc -ne 0) { throw "cannot fetch $Remote/gh-pages (exit $fetchRc)" }
  git -C $root worktree add -B gh-pages $worktree "$Remote/gh-pages"
} elseif ($lsRc -eq 2) {
  git -C $root worktree add -b gh-pages $worktree
} else {
  throw "cannot query $Remote/gh-pages (exit $lsRc); refusing to guess whether it exists"
}
if ($LASTEXITCODE) { throw 'cannot create gh-pages worktree' }

try {
  Get-ChildItem $worktree -Force | Where-Object { $_.Name -ne '.git' } | Remove-Item -Recurse -Force
  # 通配符 Copy-Item 会跳过点文件（.nojekyll / _headers），必须用 -Force 逐项枚举。
  Get-ChildItem -Path (Join-Path $root 'site/out') -Force | Copy-Item -Destination $worktree -Recurse -Force
  if (-not (Test-Path (Join-Path $worktree '.nojekyll'))) {
    throw '.nojekyll missing in worktree — GitHub Pages would run Jekyll and strip _next/'
  }
  git -C $worktree add -A
  if ($LASTEXITCODE) { throw 'git add failed' }
  git -C $worktree diff --cached --quiet
  $identical = $LASTEXITCODE -eq 0
  $ErrorActionPreference = 'Continue'
  # A fresh gh-pages branch has no commits; git log writes to stderr and we want
  # an empty subject there, not a terminating error.
  $headSubject = git -C $worktree log -1 --format=%s 2>$null
  $ErrorActionPreference = $prevEap
  if ($identical -and $headSubject -eq "deploy: static export $sha") {
    Write-Host "nothing to deploy (gh-pages already attests export $sha)"
  } else {
    # An identical export still gets an (empty) commit: the acceptance gate binds
    # deploy.gh_pages to code_sha through this subject line, so re-attesting the
    # same bytes against a new commit must be recordable.
    git -C $worktree commit --allow-empty -m "deploy: static export $sha"
    if ($LASTEXITCODE) { throw 'git commit failed' }
    git -C $worktree push $Remote gh-pages
    if ($LASTEXITCODE) { throw 'git push failed' }
    Write-Host "deployed $sha -> gh-pages (Pages URL: $SiteUrl/)"
  }
} finally {
  git -C $root worktree remove $worktree --force
}
