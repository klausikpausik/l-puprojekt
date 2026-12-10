$ProgressPreference = 'SilentlyContinue'
$names = @(
  'Camp Office', "Trapper's Homestead", 'Quonset Garage', 'Fishing Camp',
  'Pleasant Valley Farmstead', 'Community Hall', 'Milton House', 'Paradise Meadows Farm',
  'Old Spence Family Homestead', 'Hunting Lodge', 'Lonely Lighthouse', "Mountaineer's Hut",
  'Gold Mine', "Miner's Folly", 'Blackrock Prison', 'Cannery', 'Radio Control Hut',
  'Main Hangar', 'Mindful Cabin', 'Weather Station', 'Langston Mine', 'Maintenance Shed',
  'Prepper Cache', 'Bunker Alpha', 'Bunker Beta', 'Bunker Gamma', 'Bunker Omega',
  "Prepper's Abandoned Cache", 'Carter Hydro Dam', 'Grey Mother',
  'Signal Hill', 'Orca Gas Station', 'Hibernia Processing', 'The Riken',
  'Summit', "Foreman's Retreat", 'Power Plant', 'Last Resort Cannery',
  "Justy's Hovel", 'Control Tower', 'Field 31', "Boss's Settlement",
  'Concentrator', 'Old Settlement', "Trapper's Cabin", 'Blackrock Prison'
)
$titles = [uri]::EscapeDataString(($names -join '|'))
$url = "https://thelongdark.fandom.com/api.php?action=query&prop=pageimages&titles=$titles&pithumbsize=900&format=json&formatversion=2&redirects=1"
$data = (Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 40).Content | ConvertFrom-Json
$data.query.pages | Select-Object title,pageimage,@{Name='url';Expression={$_.thumbnail.source}} | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 image-candidates.json
$data.query.pages | ForEach-Object { "{0} | {1}" -f $_.title, $_.pageimage }
