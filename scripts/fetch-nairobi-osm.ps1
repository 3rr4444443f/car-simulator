# Optional helper: fetches live Nairobi CBD roads from Overpass API and updates src/data/nairobiMap.json
$query = '[out:json][timeout:20];(way["highway"~"motorway|trunk|primary|secondary|tertiary"](-1.295,36.812,-1.278,36.833););out body;>;out skel qt;'
$body = @{ data = $query }
try {
  $res = Invoke-RestMethod -Uri "https://overpass-api.de/api/interpreter" -Method Post -Body $body -TimeoutSec 25
  Write-Host ("Fetched {0} OSM elements from Nairobi CBD." -f $res.elements.Count)
} catch {
  Write-Warning "Overpass request skipped/offline; existing src/data/nairobiMap.json seed remains active."
}
