# Opens a built deck in PowerPoint, saves it with fonts embedded, exports PNG previews
# and tiles them into contact sheets for review.
param(
  [Parameter(Mandatory = $true)][string]$Name,   # file base name, e.g. Day1-Cloud-Data-AI
  [switch]$NoSheets
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot           # ...\decks
$raw = Join-Path $root "out\_raw\$Name.pptx"
$final = Join-Path $root "out\$Name.pptx"
$png = Join-Path $root "previews\$Name"
if (-not (Test-Path $raw)) { throw "not built: $raw" }
if (Test-Path $png) { Remove-Item "$png\*" -Force -Recurse -ErrorAction SilentlyContinue } else { New-Item -ItemType Directory -Force $png | Out-Null }

# PowerPoint is single-instance, so only one render may run at a time. Wait for the lock.
$lock = Join-Path $env:TEMP "upes-pptx-render.lock"
$deadline = (Get-Date).AddMinutes(60)
while ($true) {
  try { $fs = [System.IO.File]::Open($lock, 'OpenOrCreate', 'ReadWrite', 'None'); break }
  catch {
    if ((Get-Date) -gt $deadline) { throw "waited 60 minutes for other renders to finish" }
    Start-Sleep -Seconds 5
  }
}

$ppt = New-Object -ComObject PowerPoint.Application
$ppt.DisplayAlerts = 1   # ppAlertsNone
try {
  $pres = $ppt.Presentations.Open($raw, $true, $false, $false)   # ReadOnly, not Untitled, no window
  $pres.SaveCopyAs($final, 24, -1)                               # 24 = pptx, -1 = embed TrueType fonts
  $pres.Export($png, "PNG", 1600, 900)
  $count = $pres.Slides.Count
  $pres.Close()
} finally {
  $ppt.Quit()
  [System.Runtime.InteropServices.Marshal]::ReleaseComObject($ppt) | Out-Null
  $fs.Close(); $fs.Dispose()
  Remove-Item $lock -Force -ErrorAction SilentlyContinue
}
"exported $count slides -> $png"

if (-not $NoSheets) {
  Add-Type -AssemblyName System.Drawing
  $files = Get-ChildItem $png -Filter *.PNG | Sort-Object { [int]($_.BaseName -replace '\D', '') }
  $perSheet = 9; $cols = 3; $tw = 640; $th = 360; $pad = 26
  $sheetDir = Join-Path $root "previews\_sheets"
  New-Item -ItemType Directory -Force $sheetDir | Out-Null
  Get-ChildItem $sheetDir -Filter "$Name-*.png" -ErrorAction SilentlyContinue | Remove-Item -Force
  for ($i = 0; $i -lt $files.Count; $i += $perSheet) {
    $chunk = $files[$i..([Math]::Min($i + $perSheet - 1, $files.Count - 1))]
    $rows = [Math]::Ceiling($chunk.Count / $cols)
    $bmp = New-Object System.Drawing.Bitmap (($tw + $pad) * $cols + $pad), (($th + $pad + 18) * $rows + $pad)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.Clear([System.Drawing.Color]::FromArgb(70, 70, 76))
    $g.InterpolationMode = 'HighQualityBicubic'
    $font = New-Object System.Drawing.Font "Segoe UI", 13, ([System.Drawing.FontStyle]::Bold)
    for ($j = 0; $j -lt $chunk.Count; $j++) {
      $img = [System.Drawing.Image]::FromFile($chunk[$j].FullName)
      $x = $pad + ($j % $cols) * ($tw + $pad)
      $y = $pad + [Math]::Floor($j / $cols) * ($th + $pad + 18)
      $g.DrawImage($img, $x, $y, $tw, $th)
      $g.DrawString("slide $($chunk[$j].BaseName -replace '\D','')", $font, [System.Drawing.Brushes]::White, [float]$x, [float]($y + $th + 1))
      $img.Dispose()
    }
    $out = Join-Path $sheetDir ("{0}-{1:d2}.png" -f $Name, [int]([Math]::Floor($i / $perSheet) + 1))
    $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose(); $bmp.Dispose()
    $out
  }
}
