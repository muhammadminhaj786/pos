$root = Split-Path $PSScriptRoot -Parent
node "$PSScriptRoot\build.mjs"
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$profile = Join-Path $env:TEMP "pos-chrome-profile"
Get-ChildItem "$PSScriptRoot\html\*.html" | ForEach-Object {
  $png = Join-Path $root ($_.BaseName + '.png')
  $url = 'file:///' + ($_.FullName -replace '\\','/')
  $args = @('--headless=new','--disable-gpu','--hide-scrollbars',"--user-data-dir=$profile",'--window-size=1280,800','--force-device-scale-factor=2','--virtual-time-budget=1500',"--screenshot=$png",$url)
  Start-Process -FilePath $chrome -ArgumentList $args -Wait -WindowStyle Hidden
  Write-Output "rendered $png"
}
