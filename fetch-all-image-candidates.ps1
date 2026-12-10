$ProgressPreference = 'SilentlyContinue'
$ErrorActionPreference = 'Stop'
$places = Get-Content 'places_index.json' -Raw -Encoding utf8 | ConvertFrom-Json
$names = @($places | Select-Object -ExpandProperty name -Unique)
$results = @()
$batchSize = 25
for ($start = 0; $start -lt $names.Count; $start += $batchSize) {
  $end = [Math]::Min($start + $batchSize - 1, $names.Count - 1)
  $batch = @($names[$start..$end])
  $titles = [uri]::EscapeDataString(($batch -join '|'))
  $url = "https://thelongdark.fandom.com/api.php?action=query&prop=pageimages&titles=$titles&pithumbsize=900&format=json&formatversion=2&redirects=1"
  try {
    $data = (Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 40).Content | ConvertFrom-Json
    $aliases = @{}
    foreach ($pair in @($data.query.normalized) + @($data.query.redirects)) {
      if ($null -ne $pair -and $pair.from -and $pair.to) { $aliases[$pair.from] = $pair.to }
    }
    foreach ($name in $batch) {
      $target = $name
      for ($i = 0; $i -lt 3 -and $aliases.ContainsKey($target); $i++) { $target = $aliases[$target] }
      $page = $data.query.pages | Where-Object { $_.title -eq $target } | Select-Object -First 1
      $results += [pscustomobject]@{
        name = $name
        wikiTitle = $page.title
        pageimage = $page.pageimage
        url = $page.thumbnail.source
        missing = [bool]$page.missing
      }
    }
    Write-Output "Batch $([Math]::Floor($start / $batchSize) + 1): $($batch.Count) names checked"
  } catch {
    Write-Output "FAILED batch $start`: $($_.Exception.Message)"
    foreach ($name in $batch) { $results += [pscustomobject]@{name=$name;wikiTitle=$null;pageimage=$null;url=$null;missing=$true} }
  }
}
$results | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 'wiki-image-candidates.json'
$withImage = @($results | Where-Object { $_.url })
Write-Output "Found $($withImage.Count) thumbnails for $($results.Count) unique names."
