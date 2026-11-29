param([Parameter(Mandatory=$true)][string]$Source)
# Only resize/pad the generated artwork; preserve its transparent alpha.
Add-Type -AssemblyName System.Drawing
$brandingRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../public'))
$sourceImage = [Drawing.Image]::FromFile((Resolve-Path -LiteralPath $Source))
try {
  foreach ($spec in @(
    @{Name='logo-hero.png';Size=512;Scale=1.0;Opaque=$false},
    @{Name='favicon-32.png';Size=32;Scale=1.0;Opaque=$false},
    @{Name='favicon-48.png';Size=48;Scale=1.0;Opaque=$false},
    @{Name='icon-192.png';Size=192;Scale=1.0;Opaque=$false},
    @{Name='icon-512.png';Size=512;Scale=1.0;Opaque=$false},
    @{Name='icon-maskable-512.png';Size=512;Scale=0.76;Opaque=$true},
    @{Name='apple-touch-icon.png';Size=180;Scale=0.88;Opaque=$true}
  )) {
    $bitmap = New-Object Drawing.Bitmap($spec.Size,$spec.Size,[Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $graphics = [Drawing.Graphics]::FromImage($bitmap)
    try {
      $graphics.Clear($(if($spec.Opaque){[Drawing.ColorTranslator]::FromHtml('#f5f6f2')}else{[Drawing.Color]::Transparent}))
      $graphics.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $graphics.PixelOffsetMode = [Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $edge = [int]($spec.Size * $spec.Scale)
      $offset = [int](($spec.Size - $edge)/2)
      $graphics.DrawImage($sourceImage,$offset,$offset,$edge,$edge)
      $bitmap.Save((Join-Path $brandingRoot $spec.Name),[Drawing.Imaging.ImageFormat]::Png)
    } finally { $graphics.Dispose(); $bitmap.Dispose() }
  }
} finally { $sourceImage.Dispose() }
