# Broken-link check for the Kurinda site. No install needed.
# Run from the repo root:  powershell -ExecutionPolicy Bypass -File .claude\check-links.ps1
# Checks every href/src/content URL in index.html and 404.html, every href in content/story.json,
# url() in css/style.css, and the files the JS fetches or imports. Local files must exist, PDFs must
# start with %PDF, #anchors must match an id in index.html, external URLs must answer 200 (HEAD, then GET),
# mailto must be info@kurinda.space. https://kurinda.space/... is checked as a local file (the live site is main).
param([switch]$Offline, [switch]$All)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$email = 'info@kurinda.space'
$refs = New-Object System.Collections.Generic.List[object]
function Add-Ref($from, $url, $kind = '') { $refs.Add([pscustomobject]@{ From = $from; Url = $url; Kind = $kind }) }
function Line-Of($text, $idx) { ($text.Substring(0, $idx) -split "`n").Count }

foreach ($page in 'index.html', '404.html') {
  $p = Join-Path $root $page; if (-not (Test-Path $p)) { continue }
  $t = [IO.File]::ReadAllText($p)
  foreach ($m in [regex]::Matches($t, '<(link|a|img|script|meta)\b[^>]*>')) {
    $tag = $m.Value
    $u = [regex]::Match($tag, '\b(?:href|src)\s*=\s*"([^"]*)"')
    if (-not $u.Success -and $tag -match 'property="og:(url|image)"') { $u = [regex]::Match($tag, '\bcontent\s*=\s*"([^"]*)"') }
    if (-not $u.Success) { continue }
    $kind = if ($tag -match 'rel="preconnect"') { 'preconnect' } else { '' }
    Add-Ref "$($page):$(Line-Of $t $m.Index)" $u.Groups[1].Value $kind
  }
}
$sj = [IO.File]::ReadAllText((Join-Path $root 'content\story.json'))
foreach ($m in [regex]::Matches($sj, '"href"\s*:\s*"([^"]*)"')) { Add-Ref "content/story.json:$(Line-Of $sj $m.Index)" $m.Groups[1].Value }
if ($sj -match '"email"\s*:\s*"([^"]*)"') { Add-Ref 'content/story.json (site.email)' "mailto:$($Matches[1])" }
$css = [IO.File]::ReadAllText((Join-Path $root 'css\style.css'))
foreach ($m in [regex]::Matches($css, 'url\(\s*[''"]?([^''")]+)')) { Add-Ref "css/style.css:$(Line-Of $css $m.Index)" ('css/' + $m.Groups[1].Value) }
# files the JS fetches or imports (paths relative to the page, or to the module for ./ imports)
Get-ChildItem (Join-Path $root 'js') -Recurse -Filter *.js | ForEach-Object {
  $jt = [IO.File]::ReadAllText($_.FullName); $rel = $_.FullName.Substring($root.Length + 1).Replace('\', '/'); $dir = Split-Path $rel
  foreach ($m in [regex]::Matches($jt, '(?:from\s+|import\(\s*)''(\./[^'']+)''')) { Add-Ref "$($rel):$(Line-Of $jt $m.Index)" (($dir.Replace('\', '/') + '/' + $m.Groups[1].Value.Substring(2))) }
  foreach ($m in [regex]::Matches($jt, '''((?:assets|content)/[^''\s]+\.[a-z0-9]+)''')) { Add-Ref "$($rel):$(Line-Of $jt $m.Index)" $m.Groups[1].Value }
}

$ids = [regex]::Matches([IO.File]::ReadAllText((Join-Path $root 'index.html')), '\bid="([^"]+)"') | ForEach-Object { $_.Groups[1].Value }
$web = @{}
function Test-Web($url) {
  if ($web.ContainsKey($url)) { return $web[$url] }
  $code = $null
  foreach ($method in 'Head', 'Get') {
    try { $r = Invoke-WebRequest -Uri $url -Method $method -UseBasicParsing -MaximumRedirection 5 -TimeoutSec 20 -UserAgent 'link-check'; $code = [int]$r.StatusCode }
    catch { if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode } else { $code = $_.Exception.Message } }
    if ($code -eq 200) { break }
  }
  $web[$url] = $code; return $code
}
$out = foreach ($r in $refs) {
  $u = $r.Url; $ok = $false; $note = ''
  if ($u -like 'mailto:*') { $ok = $u -eq "mailto:$email"; $note = 'mailto' }
  elseif ($u.StartsWith('#')) { $ok = $ids -contains $u.Substring(1); $note = 'anchor' }
  elseif ($u -match '^https://kurinda\.space/(.*)$') { $f = $Matches[1]; if (-not $f) { $f = 'index.html' }; $ok = Test-Path (Join-Path $root $f); $note = "own URL, checked as local $f" }
  elseif ($u -match '^https?://') {
    if ($Offline) { $note = 'skipped (offline)'; $ok = $true }
    else { $c = Test-Web $u; if ($r.Kind -eq 'preconnect') { $ok = $c -is [int] -and $c -lt 500; $note = "preconnect, host answers $c" } else { $ok = $c -eq 200; $note = "HTTP $c" } }
  }
  else {
    $f = ($u -split '[?#]')[0].TrimStart('/'); if ($f -eq '' -or $f.EndsWith('/')) { $f += 'index.html' }; $full = [IO.Path]::GetFullPath((Join-Path $root $f))
    $ok = Test-Path $full -PathType Leaf; $note = 'local'
    if ($ok -and $full -like '*.pdf') { $fs = [IO.File]::OpenRead($full); $b = New-Object byte[] 4; [void]$fs.Read($b, 0, 4); $fs.Close(); $ok = [Text.Encoding]::ASCII.GetString($b) -eq '%PDF'; $note = 'local PDF' + $(if ($ok) { ', starts %PDF' } else { ', NOT a PDF' }) }
    if ($u -match '#(.+)$' -and $ok) { $ok = $ids -contains $Matches[1]; $note += ', anchor' }
  }
  [pscustomobject]@{ OK = $(if ($ok) { 'ok' } else { 'FAIL' }); From = $r.From; Url = $u; Note = $note }
}
$(if ($All) { $out } else { $out | Where-Object OK -eq "FAIL" }) | Sort-Object Url, From | Format-Table -AutoSize -Wrap | Out-String -Width 220
$bad = @($out | Where-Object OK -eq 'FAIL')
"{0} references, {1} unique URLs, {2} failures" -f $out.Count, ($out.Url | Sort-Object -Unique).Count, $bad.Count
if ($bad.Count) { exit 1 }
