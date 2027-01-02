# Lokaler Testserver der Inselrunde. Nur ASCII in dieser Datei, Windows PowerShell 5.1 liest sie sonst falsch.
# Liefert einen Ordner nur an diesen PC aus (127.0.0.1), haengt messung.js vor die Skripte des Spiels und speichert Ergebnisse.
param([string]$Ordner,[string]$Name='Inselrunde',[int]$Port=8123,[switch]$OhneBrowser)
$ErrorActionPreference='Stop'
$hier=Split-Path -Parent $MyInvocation.MyCommand.Path
$wurzel=(Resolve-Path -LiteralPath $Ordner).Path
$aus=Join-Path $hier 'ergebnisse'
if(-not (Test-Path -LiteralPath $aus)){New-Item -ItemType Directory -Force -Path $aus | Out-Null}
$typen=@{'.html'='text/html; charset=utf-8';'.js'='text/javascript; charset=utf-8';'.json'='application/json';'.webp'='image/webp';'.jpg'='image/jpeg';'.png'='image/png';'.woff2'='font/woff2';'.svg'='image/svg+xml'}
$horcher=New-Object System.Net.HttpListener
$horcher.Prefixes.Add("http://localhost:$Port/")
try{$horcher.Start()}catch{Write-Host "Port $Port ist belegt. Laeuft der Test schon in einem anderen Fenster?";Read-Host 'Enter zum Schliessen';exit 1}
$url="http://localhost:$Port/"
Write-Host ''
Write-Host "  $Name laeuft unter $url"
Write-Host '  Dieses Fenster offen lassen. Zum Beenden hier Strg+C druecken oder das Fenster schliessen.'
Write-Host "  Ergebnisse: $aus"
if(-not $OhneBrowser){
  $orte=@("$env:ProgramFiles\Google\Chrome\Application\chrome.exe","${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe","$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe","${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe","$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe")
  $b=$orte | Where-Object {Test-Path -LiteralPath $_} | Select-Object -First 1
  if($b){
    $profil=Join-Path $env:LOCALAPPDATA 'InselrundeTest'
    Write-Host "  Browser: $b"
    Start-Process -FilePath $b -ArgumentList @("--user-data-dir=`"$profil`"",'--no-first-run','--no-default-browser-check','--start-fullscreen','--new-window',$url)
  }else{Start-Process $url}
}
$stand='<script>self.MESS_STAND='+(ConvertTo-Json $Name)+'</script><script src="/__mess/messung.js"></script>'
$utf8=New-Object System.Text.UTF8Encoding($false)
while($horcher.IsListening){
  $k=$horcher.GetContext();$f=$k.Request;$a=$k.Response
  try{
    $pfad=[Uri]::UnescapeDataString($f.Url.AbsolutePath)
    $a.Headers['Cache-Control']='no-cache'
    if($pfad -eq '/__mess/ergebnis' -and $f.HttpMethod -eq 'POST'){
      $l=New-Object System.IO.StreamReader($f.InputStream,$utf8);$t=$l.ReadToEnd();$l.Dispose()
      $m="`n=====DATEN=====`n";$i=$t.IndexOf($m,[StringComparison]::Ordinal);if($i -lt 0){$a.StatusCode=400;$a.Close();continue}
      $n=(Get-Date -Format 'yyyy-MM-dd_HH-mm-ss')+'_'+($Name -replace '[^A-Za-z0-9]+','-')
      [IO.File]::WriteAllText((Join-Path $aus "$n.json"),$t.Substring($i+$m.Length),$utf8)
      [IO.File]::WriteAllText((Join-Path $aus "$n.txt"),$t.Substring(0,$i),$utf8)
      Write-Host "  Ergebnis gespeichert: $n.txt"
      $a.StatusCode=204;$a.Close();continue
    }
    if($pfad -eq '/__mess/messung.js'){$datei=Join-Path $hier 'messung.js'}
    else{
      if($pfad.EndsWith('/')){$pfad+='index.html'}
      $datei=[IO.Path]::GetFullPath((Join-Path $wurzel $pfad.TrimStart('/')))
      if(-not $datei.StartsWith($wurzel+[IO.Path]::DirectorySeparatorChar)){$a.StatusCode=403;$a.Close();continue}
    }
    if(-not (Test-Path -LiteralPath $datei -PathType Leaf)){$a.StatusCode=404;$a.Close();continue}
    $e=[IO.Path]::GetExtension($datei).ToLower()
    $a.ContentType=if($typen.ContainsKey($e)){$typen[$e]}else{'application/octet-stream'}
    $a.Headers['Last-Modified']=[IO.File]::GetLastWriteTimeUtc($datei).ToString('r')
    $bytes=[IO.File]::ReadAllBytes($datei)
    if($datei -eq (Join-Path $wurzel 'index.html')){
      $t=$utf8.GetString($bytes);$i=$t.IndexOf('<head>')
      if($i -ge 0){$bytes=$utf8.GetBytes($t.Insert($i+6,$stand))}
    }
    if($f.HttpMethod -ne 'HEAD'){$a.ContentLength64=$bytes.Length;$a.OutputStream.Write($bytes,0,$bytes.Length)}
    $a.Close()
  }catch{try{$a.Abort()}catch{}}
}
