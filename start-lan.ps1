param(
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$args
)

$route = Get-NetRoute -DestinationPrefix "0.0.0.0/0" |
  Where-Object { $_.NextHop -ne "0.0.0.0" } |
  Sort-Object RouteMetric, InterfaceMetric |
  Select-Object -First 1

if (-not $route) {
  throw "Impossible de detecter l'interface reseau active pour Expo LAN."
}

$ip = Get-NetIPAddress -AddressFamily IPv4 -InterfaceIndex $route.InterfaceIndex |
  Where-Object {
    $_.IPAddress -notlike "127.*" -and
    $_.IPAddress -notlike "169.254*"
  } |
  Select-Object -First 1 -ExpandProperty IPAddress

if (-not $ip) {
  throw "Impossible de detecter une IPv4 locale pour Expo LAN."
}

$projectPath = (Resolve-Path $PSScriptRoot).Path
$escapedProjectPath = [Regex]::Escape($projectPath)

Get-CimInstance Win32_Process -Filter "name = 'node.exe'" |
  Where-Object {
    $_.CommandLine -match $escapedProjectPath -and
    $_.CommandLine -match "expo" -and
    $_.CommandLine -match "start"
  } |
  ForEach-Object {
    Write-Host "Arret de l'ancien serveur Expo (PID $($_.ProcessId))"
    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
  }

$env:REACT_NATIVE_PACKAGER_HOSTNAME = $ip
$env:EXPO_NO_TELEMETRY = "1"
Remove-Item Env:\EXPO_OFFLINE -ErrorAction SilentlyContinue

Write-Host "Expo LAN sur $ip"

npx.cmd expo start --lan --clear @args
