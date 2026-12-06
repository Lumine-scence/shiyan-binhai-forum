# 实验滨海论坛 · 一键启动（Windows）
# 用法：右键「使用 PowerShell 运行」，或在终端执行 .\start.ps1

$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $here

# 1. 找 Node（优先系统 PATH，其次 DSH 内置运行时）
$node = $null
$candidates = @(
  'node',
  "$env:ProgramFiles\nodejs\node.exe",
  "$env:LOCALAPPDATA\Programs\nodejs\node.exe",
  'C:\Users\Lumine\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe'
)
foreach ($c in $candidates) {
  try {
    $v = & $c -v 2>$null
    if ($v -match '^v(\d+)\.(\d+)') {
      $major = [int]$Matches[1]; $minor = [int]$Matches[2]
      if ($major -gt 22 -or ($major -eq 22 -and $minor -ge 5)) { $node = $c; break }
      elseif (-not $node) { $node = $c; Write-Host "⚠ Node $v 低于 22.5，node:sqlite 可能不可用" -ForegroundColor Yellow }
    }
  } catch {}
}
if (-not $node) {
  Write-Host "✗ 未找到 Node.js，请先安装 Node 22.5+ ：https://nodejs.org/" -ForegroundColor Red
  exit 1
}
Write-Host "✓ Node: $(& $node -v)  ($node)" -ForegroundColor Green

# 2. 安装依赖
if (-not (Test-Path "$here\node_modules\next")) {
  Write-Host "→ 安装依赖…" -ForegroundColor Cyan
  # 优先 pnpm，没有就用 npm
  $pnpm = Get-Command pnpm -ErrorAction SilentlyContinue
  if ($pnpm) { & pnpm install --ignore-scripts }
  else {
    $npm = Get-Command npm -ErrorAction SilentlyContinue
    if ($npm) { & npm install --ignore-scripts }
    else { Write-Host "✗ 需要 npm 或 pnpm" -ForegroundColor Red; exit 1 }
  }
}

# 3. 端口
$port = if ($env:PORT) { $env:PORT } else { 3210 }

Write-Host ""
Write-Host "═══════════════════════════════════════" -ForegroundColor Green
Write-Host "  实验滨海论坛" -ForegroundColor Green
Write-Host "  天津市实验中学滨海学校 · 校内论坛" -ForegroundColor Green
Write-Host "═══════════════════════════════════════" -ForegroundColor Green
Write-Host "  访问地址： http://localhost:$port" -ForegroundColor White
Write-Host "  管理员：   #0001（初始密码见首次启动日志，或设 FORUM_ADMIN_PASSWORD）" -ForegroundColor White
Write-Host "  按 Ctrl+C 停止" -ForegroundColor DarkGray
Write-Host ""

$env:NODE_ENV = 'production'
& $node "node_modules\next\dist\bin\next" start -p $port -H 0.0.0.0

