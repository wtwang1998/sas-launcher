param(
  [Parameter(Mandatory=$true)][string]$Out,
  [int]$Width = 2144,
  [int]$Height = 1520,
  [int]$X = 100,
  [int]$Y = 100,
  [int]$ProcId = 0
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Runtime.InteropServices;
public static class ShotWin {
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr hWnd, int X, int Y, int W, int H, bool repaint);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int cmd);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr hWnd, IntPtr hdc, uint flags);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; }
}
"@

[ShotWin]::SetProcessDPIAware() | Out-Null

if ($ProcId -eq 0) {
  $ProcId = (Get-Process sas-launcher -ErrorAction Stop | Sort-Object StartTime -Descending | Select-Object -First 1).Id
}
$proc = Get-Process -Id $ProcId -ErrorAction Stop
$hwnd = $proc.MainWindowHandle
if ($hwnd -eq [IntPtr]::Zero) { throw "process $ProcId has no main window" }

function Get-WindowBitmap([IntPtr]$handle, [int]$w, [int]$h) {
  $bitmap = New-Object System.Drawing.Bitmap($w, $h)
  $gfx = [System.Drawing.Graphics]::FromImage($bitmap)
  $gfx.Clear([System.Drawing.Color]::Black)
  $hdc = $gfx.GetHdc()
  $ok = [ShotWin]::PrintWindow($handle, $hdc, 2)
  $gfx.ReleaseHdc($hdc)
  $gfx.Dispose()
  if (-not $ok) { throw 'PrintWindow failed' }
  return $bitmap
}

function Get-BlackInsets([System.Drawing.Bitmap]$bitmap) {
  $w = $bitmap.Width
  $h = $bitmap.Height
  $mx = [int]($w / 2)
  $my = [int]($h / 2)
  $left = 0
  while ($left -lt $w) {
    $c = $bitmap.GetPixel($left, $my)
    if (-not ($c.R -eq 0 -and $c.G -eq 0 -and $c.B -eq 0)) { break }
    $left++
  }
  $right = 0
  while ($right -lt $w) {
    $c = $bitmap.GetPixel($w - 1 - $right, $my)
    if (-not ($c.R -eq 0 -and $c.G -eq 0 -and $c.B -eq 0)) { break }
    $right++
  }
  $top = 0
  while ($top -lt $h) {
    $c = $bitmap.GetPixel($mx, $top)
    if (-not ($c.R -eq 0 -and $c.G -eq 0 -and $c.B -eq 0)) { break }
    $top++
  }
  $bottom = 0
  while ($bottom -lt $h) {
    $c = $bitmap.GetPixel($mx, $h - 1 - $bottom)
    if (-not ($c.R -eq 0 -and $c.G -eq 0 -and $c.B -eq 0)) { break }
    $bottom++
  }
  return @($left, $right, $top, $bottom)
}

[ShotWin]::ShowWindow($hwnd, 9) | Out-Null
Start-Sleep -Milliseconds 150
$current = New-Object ShotWin+RECT
[ShotWin]::GetWindowRect($hwnd, [ref]$current) | Out-Null
$outerW = $current.Right - $current.Left
$outerH = $current.Bottom - $current.Top
$bitmap = Get-WindowBitmap $hwnd $outerW $outerH
$insets = Get-BlackInsets $bitmap
$contentW = $outerW - $insets[0] - $insets[1]
$contentH = $outerH - $insets[2] - $insets[3]
for ($pass = 0; $pass -lt 3; $pass++) {
  if ($contentW -eq $Width -and $contentH -eq $Height) { break }
  $outerW += ($Width - $contentW)
  $outerH += ($Height - $contentH)
  if ($bitmap) { $bitmap.Dispose() }
  [ShotWin]::MoveWindow($hwnd, $X, $Y, $outerW, $outerH, $true) | Out-Null
  Start-Sleep -Milliseconds 600
  $bitmap = Get-WindowBitmap $hwnd $outerW $outerH
  $insets = Get-BlackInsets $bitmap
  $contentW = $outerW - $insets[0] - $insets[1]
  $contentH = $outerH - $insets[2] - $insets[3]
}

$left, $right, $top, $bottom = $insets
if ($contentW -ne $Width -or $contentH -ne $Height) {
  throw "capture is ${contentW}x${contentH}, expected ${Width}x${Height} (insets $left,$right,$top,$bottom)"
}

$crop = New-Object System.Drawing.Bitmap($Width, $Height)
$gfx = [System.Drawing.Graphics]::FromImage($crop)
$gfx.DrawImage(
  $bitmap,
  (New-Object System.Drawing.Rectangle(0, 0, $Width, $Height)),
  (New-Object System.Drawing.Rectangle($left, $top, $Width, $Height)),
  [System.Drawing.GraphicsUnit]::Pixel
)
$gfx.Dispose()
$bitmap.Dispose()

$dir = Split-Path -Parent $Out
if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
$crop.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png)
$crop.Dispose()
Write-Output ("{0} {1}x{2} outer={3}x{4} insets={5},{6},{7},{8}" -f $Out, $Width, $Height, $outerW, $outerH, $left, $right, $top, $bottom)
