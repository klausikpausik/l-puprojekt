$ProgressPreference = 'SilentlyContinue'
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force -Path 'place-images' | Out-Null
$skip = @("Trapper's Homestead", 'Blackrock Prison', 'Grey Mother', 'Cannery', "Trapper's Cabin")
$candidates = Get-Content 'image-candidates.json' -Raw | ConvertFrom-Json
$entries = @()
foreach ($candidate in $candidates) {
  if (-not $candidate.url -or $skip -contains $candidate.title) { continue }
  $slug = ($candidate.title.ToLowerInvariant() -replace '[^a-z0-9]+','-').Trim('-')
  $extension = [IO.Path]::GetExtension($candidate.pageimage).ToLowerInvariant()
  if ($extension -notin @('.jpg', '.jpeg', '.png', '.webp')) { $extension = '.jpg' }
  $path = "place-images/$slug$extension"
  try {
    Invoke-WebRequest -Uri $candidate.url -OutFile $path -UseBasicParsing -TimeoutSec 30 -Headers @{Referer='https://thelongdark.fandom.com/';'User-Agent'='Mozilla/5.0'}
    if ((Get-Item $path).Length -lt 1000) { throw 'Image too small' }
    $entries += [pscustomobject]@{name=$candidate.title;path=$path;source=('https://thelongdark.fandom.com/wiki/' + [uri]::EscapeDataString($candidate.title));generic=($candidate.title -eq 'Prepper Cache')}
    Write-Output "OK $($candidate.title)"
  } catch {
    Write-Output "FAILED $($candidate.title): $($_.Exception.Message)"
    Remove-Item -LiteralPath $path -ErrorAction SilentlyContinue
  }
}
$entries | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 'location-images.json'
Write-Output "Saved $($entries.Count) location images."
