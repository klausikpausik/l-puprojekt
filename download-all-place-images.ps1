$ProgressPreference = 'SilentlyContinue'
$ErrorActionPreference = 'Continue'
New-Item -ItemType Directory -Force -Path 'place-images' | Out-Null
$places = Get-Content 'places_index.json' -Raw -Encoding utf8 | ConvertFrom-Json
$candidates = Get-Content 'wiki-image-candidates.json' -Raw -Encoding utf8 | ConvertFrom-Json
$existing = Get-Content 'location-images.json' -Raw -Encoding utf8 | ConvertFrom-Json
$counts = @{}
foreach ($place in $places) {
  if (-not $counts.ContainsKey($place.name)) { $counts[$place.name] = 0 }
  $counts[$place.name]++
}
$existingNames = @{}
foreach ($image in $existing) { $existingNames[$image.name] = $true }
$existingNames["Trapper's Homestead"] = $true
$existingNames['Blackrock Prison'] = $true
$downloaded = @()
$failed = @()
if (Test-Path 'downloaded-place-images.json') {
  $parsed = Get-Content 'downloaded-place-images.json' -Raw -Encoding utf8 | ConvertFrom-Json
  foreach ($image in $parsed) {
    if ($image.name) {
      $downloaded += $image
      $existingNames[$image.name] = $true
    }
  }
}
$targets = @($candidates | Where-Object {
  $_.url -and $_.wikiTitle -ieq $_.name -and $counts[$_.name] -eq 1 -and -not $existingNames.ContainsKey($_.name)
})
Write-Output "Downloading $($targets.Count) exact-match place photos."
$index = 0
foreach ($candidate in $targets) {
  $index++
  $slug = ($candidate.name.ToLowerInvariant() -replace '[^a-z0-9]+','-').Trim('-')
  $extension = [IO.Path]::GetExtension($candidate.pageimage).ToLowerInvariant()
  if ($extension -notin @('.jpg', '.jpeg', '.png', '.webp')) { $extension = '.jpg' }
  $path = "place-images/$slug$extension"
  try {
    if (-not (Test-Path $path) -or (Get-Item $path).Length -lt 1000) {
      Invoke-WebRequest -Uri $candidate.url -OutFile $path -UseBasicParsing -TimeoutSec 30 -Headers @{Referer='https://thelongdark.fandom.com/';'User-Agent'='Mozilla/5.0'}
    }
    if ((Get-Item $path).Length -lt 1000) { throw 'Image too small' }
    $downloaded += [pscustomobject]@{
      name = $candidate.name
      path = $path
      source = 'https://thelongdark.fandom.com/wiki/' + [uri]::EscapeDataString($candidate.wikiTitle)
      generic = $false
    }
  } catch {
    $failed += [pscustomobject]@{name=$candidate.name;reason=$_.Exception.Message}
    Write-Output "FAILED $($candidate.name): $($_.Exception.Message)"
  }
  if ($index % 25 -eq 0 -or $index -eq $targets.Count) {
    $downloaded | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 'downloaded-place-images.json'
    $failed | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 'image-download-failures.json'
    Write-Output "$index / $($targets.Count) attempted; $($downloaded.Count) saved; $($failed.Count) failed."
  }
}
