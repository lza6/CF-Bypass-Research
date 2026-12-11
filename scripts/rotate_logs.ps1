# solver 日志轮转：*.log 超限即 gzip 归档，然后把活动文件原子截断。
# 归档发生在截断之前（完整快照）；截断用 ReadWrite 共享句柄 SetLength(0)，
# solver 的 append 句柄（O_APPEND 每次写前 seek EOF）不会回写旧 offset。
# 若句柄被独占打开（无 FileShare.Write），本脚本 SKIP 并记录，绝不半写。
# 阈值默认 50MB（正常增速数月不触发）；参数可调。
param(
    [int]$MaxMB = 50
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$maxBytes = [int64]$MaxMB * 1MB
$archive = Join-Path $root "solver\logs\archive"
New-Item -ItemType Directory -Force -Path $archive | Out-Null
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
foreach ($f in Get-ChildItem -Path $root -Filter "*.log" -File) {
    if ($f.Length -le $maxBytes) { continue }
    try {
        $gz = Join-Path $archive ("{0}.{1}.gz" -f $f.Name, $stamp)
        # 1) 归档完整内容（共享只读句柄）
        $src = [System.IO.File]::Open($f.FullName, 'Open', 'Read', 'ReadWrite')
        $dst = [System.IO.File]::Create($gz)
        $gzip = New-Object System.IO.Compression.GZipStream($dst, [System.IO.Compression.CompressionMode]::Compress)
        $src.CopyTo($gzip); $gzip.Close(); $dst.Close(); $src.Close()
        $preBytes = $f.Length
        # 2) 原子截断（共享读写句柄；独占打开时这里会抛异常并走 SKIP）
        $trunc = [System.IO.File]::Open($f.FullName, 'Open', 'Write', 'ReadWrite')
        $trunc.SetLength(0); $trunc.Close()
        Add-Content -Path (Join-Path $archive "rotate.log") -Value ("{0} {1} {2} bytes -> archived {3}, truncated" -f $stamp, $f.Name, $preBytes, (Split-Path $gz -Leaf))
    } catch {
        Add-Content -Path (Join-Path $archive "rotate.log") -Value ("{0} {1} SKIP: {2}" -f $stamp, $f.Name, $_.Exception.Message)
    }
}
