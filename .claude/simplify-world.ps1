# Simplify a world-atlas TopoJSON (window.WORLD=...) arc by arc with Douglas-Peucker.
# Shared arcs stay shared, so country borders still meet. Writes window.WORLD=... again.
param([string]$In, [string]$Out, [double]$Tol = 0.12, [double]$NearTol = 0.02, [double]$NearDeg = 14, [int]$Q = 20000)
Add-Type -TypeDefinition @"
using System; using System.Collections.Generic;
public static class DP {
  static void Rec(double[] x, double[] y, int a, int b, double t2, bool[] keep){
    if (b <= a + 1) return; double dx=x[b]-x[a], dy=y[b]-y[a], L=dx*dx+dy*dy; int bi=-1; double bd=-1;
    for (int i=a+1;i<b;i++){ double d; if (L==0){ double ex=x[i]-x[a], ey=y[i]-y[a]; d=ex*ex+ey*ey; } else { double c=(x[i]-x[a])*dy-(y[i]-y[a])*dx; d=c*c/L; } if (d>bd){bd=d;bi=i;} }
    if (bd > t2){ keep[bi]=true; Rec(x,y,a,bi,t2,keep); Rec(x,y,bi,b,t2,keep); } }
  public static int[] Run(double[] x, double[] y, double tol){
    int n=x.Length; double t=tol; List<int> o=null;
    for (int pass=0; pass<12; pass++){
      bool[] keep=new bool[n]; keep[0]=true; keep[n-1]=true; Rec(x,y,0,n-1,t*t,keep);
      // a closed arc (a whole island) keeps at least 4 points
      if (n>2 && x[0]==x[n-1] && y[0]==y[n-1]){ int mid=0; double bd=-1; for(int i=1;i<n-1;i++){double ex=x[i]-x[0],ey=y[i]-y[0],d=ex*ex+ey*ey; if(d>bd){bd=d;mid=i;}} keep[mid]=true; Rec(x,y,0,mid,t*t,keep); Rec(x,y,mid,n-1,t*t,keep); }
      o=new List<int>(); for(int i=0;i<n;i++) if(keep[i]) o.Add(i);
      bool closed = n>2 && x[0]==x[n-1] && y[0]==y[n-1];
      if (!closed || o.Count>=4 || o.Count==n) break; t/=2; }
    return o.ToArray(); } }
"@
$txt = [IO.File]::ReadAllText($In)
$json = $txt.Substring($txt.IndexOf('{'), $txt.LastIndexOf('}') - $txt.IndexOf('{') + 1)
Add-Type -AssemblyName System.Web.Extensions
$ser = New-Object System.Web.Script.Serialization.JavaScriptSerializer
$ser.MaxJsonLength = 50MB
$T = $ser.DeserializeObject($json)
$sx = [double]$T['transform']['scale'][0]; $sy = [double]$T['transform']['scale'][1]
$tx = [double]$T['transform']['translate'][0]; $ty = [double]$T['transform']['translate'][1]
$nsx = 360.0 / ($Q - 1); $nsy = 180.0 / ($Q - 1); $ntx = -180.0; $nty = -90.0
$before = 0; $after = 0
$newArcs = New-Object System.Collections.Generic.List[object]
foreach ($a in $T['arcs']) {
  $n = $a.Count; $x = New-Object double[] $n; $y = New-Object double[] $n; $qx = 0; $qy = 0
  for ($i = 0; $i -lt $n; $i++) { $qx += [int]$a[$i][0]; $qy += [int]$a[$i][1]; $x[$i] = $qx * $sx + $tx; $y[$i] = $qy * $sy + $ty }
  $near = $false; for ($i = 0; $i -lt $n; $i++) { if ([Math]::Abs($x[$i] - 29.9) -lt $NearDeg -and [Math]::Abs($y[$i] + 1.9) -lt $NearDeg) { $near = $true; break } }
  $keep = [DP]::Run($x, $y, $(if ($near) { $NearTol } else { $Tol })); $before += $n
  $pts = New-Object System.Collections.Generic.List[object]; $px = 0; $py = 0; $first = $true
  foreach ($k in $keep) {
    $gx = [int][Math]::Round(($x[$k] - $ntx) / $nsx); $gy = [int][Math]::Round(($y[$k] - $nty) / $nsy)
    if (-not $first -and $gx -eq $px -and $gy -eq $py -and $k -ne $keep[-1]) { continue }
    if ($first) { $pts.Add(@($gx, $gy)) } else { $pts.Add(@(($gx - $px), ($gy - $py))) }
    $px = $gx; $py = $gy; $first = $false
  }
  if ($pts.Count -lt 2) { $pts.Add(@(0, 0)) }
  $after += $pts.Count; $newArcs.Add($pts.ToArray())
}
$T['arcs'] = $newArcs.ToArray()
$T['transform'] = @{ scale = @($nsx, $nsy); translate = @($ntx, $nty) }
$T.Remove('bbox') | Out-Null
$body = $ser.Serialize($T)
$head = "/* Natural Earth 1:50m countries via world-atlas v2 (https://github.com/topojson/world-atlas), public domain.`n   Simplified for this site: Douglas-Peucker, tolerance $Tol degrees ($NearTol within $NearDeg degrees of Rwanda), per shared arc. */`n"
[IO.File]::WriteAllText($Out, $head + 'window.WORLD=' + $body + ";`n")
Write-Host "points $before -> $after; bytes" (Get-Item $Out).Length
