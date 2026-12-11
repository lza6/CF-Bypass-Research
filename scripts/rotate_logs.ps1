# solver 日志轮转：*.log 超限即 gzip 归档，然后把活动文件截断。
# 扫描目录与归档位置对齐（run.ps1 单实例写仓库根；run-pool.ps1 多实例写 logs/）。
# 归档发生在截断之前（完整快照）；用同一个 ReadWrite 共享句柄读取并截断，
# 把 copy→truncate 之间的窗口缩到最小；该窗口内写入的行会丢失，rotate.log 如实记录。
# 若句柄被独占打开（无 FileShare.Write），本脚本 SKIP 并记录，绝不半写。
param(
    [int]$MaxMB = 50,
    [string[]]$LogDirs = @()
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
if (-not $LogDirs -or $LogDirs.Count -eq 0) {
    $LogDirs = @($root, (Join-Path $root "logs"), (Join-Path $root "solver\logs"))
}
$maxBytes = [int64]$MaxMB * 1MB
$archive = Join-Path $root "solver\logs\archive"
New-Item -ItemType Directory -Force -Path $archive | Out-Null
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$rotated = 0
$skipped = 0
foreach ($dir in ($LogDirs | Where-Object { Test-Path $_ })) {
    foreach ($f in Get-ChildItem -Path $dir -Filter "*.log" -File) {
        if ($f.Length -le $maxBytes) { continue }
        try {
            $gz = Join-Path $archive ("{0}.{1}.gz" -f $f.Name, $stamp)
            $tmp = "$gz.tmp"
            # 1) 共享读写句柄：读取已落盘字节数并归档（先写 .tmp，成功后改名）。
            $h = [System.IO.File]::Open($f.FullName, 'Open', 'ReadWrite', 'ReadWrite')
            $dst = $null
            $gzip = $null
            try {
                $copied = $h.Length
                $dst = [System.IO.File]::Create($tmp)
                $gzip = New-Object System.IO.Compression.GZipStream($dst, [System.IO.Compression.CompressionMode]::Compress)
                $h.Position = 0
                $buffer = New-Object byte[] 65536
                $remaining = $copied
                while ($remaining -gt 0) {
                    $want = [Math]::Min($buffer.Length, $remaining)
                    $n = $h.Read($buffer, 0, $want)
                    if ($n -le 0) { break }
                    $gzip.Write($buffer, 0, $n)
                    $remaining -= $n
                }
                $gzip.Dispose(); $gzip = $null
                $dst.Dispose(); $dst = $null
            } finally {
                if ($gzip) { $gzip.Dispose() }
                if ($dst) { $dst.Dispose() }
                if ($h) { $h.Dispose() }
            }
            Move-Item $tmp $gz -Force
            # 2) 重新以共享写句柄截断（独占打开会在这里抛异常并走 SKIP）。
            $trunc = [System.IO.File]::Open($f.FullName, 'Open', 'Write', 'ReadWrite')
            $trunc.SetLength(0); $trunc.Close()
            $rotated += 1
            Add-Content -Path (Join-Path $archive "rotate.log") -Value ("{0} {1} {2} bytes archived->{3}, truncated (lines appended after copy start may be dropped)" -f $stamp, $f.Name, $copied, (Split-Path $gz -Leaf))
        } catch {
            $skipped += 1
            Add-Content -Path (Join-Path $archive "rotate.log") -Value ("{0} {1} SKIP: {2}" -f $stamp, $f.Name, $_.Exception.Message)
        }
    }
}
Write-Host ("rotate_logs: rotated {0}, skipped {1} (scanned {2} dirs, threshold {3} MB)" -f $rotated, $skipped, $LogDirs.Count, $MaxMB)
if ($rotated -eq 0 -and $skipped -eq 0) {
    Write-Host "rotate_logs: no log exceeded the threshold (nothing to do)"
}
