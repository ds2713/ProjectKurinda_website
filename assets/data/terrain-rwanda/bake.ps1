# Bakes the 12 Terrain Tiles for Rwanda (assets/data/terrain-rwanda) into one small grey PNG
# for stop 2: assets/data/rwanda-elev.png. Run once from the repo root in Windows PowerShell:
#   powershell -ExecutionPolicy Bypass -File assets/data/terrain-rwanda/bake.ps1
# Pixel value: 0 = open water (flat lakes), else 1 + (elevation - 900 m) / 16 m.
# Grid: zoom-9 web-mercator pixels X0..X0+2*w, Y0..Y0+2*h (tile 297,257 origin), smoothed, halved.
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System; using System.Drawing; using System.Drawing.Imaging; using System.Runtime.InteropServices;
public static class Bake {
  public static string Run(string dir, string outPath) {
    int TX0 = 297, TY0 = 257, NX = 3, NY = 4, Z = 9; double NW = 256.0 * Math.Pow(2, Z);
    int FW = NX * 256, FH = NY * 256; var E = new double[FW * FH];
    for (int tx = 0; tx < NX; tx++) for (int ty = 0; ty < NY; ty++) {
      using (var b = new Bitmap(System.IO.Path.Combine(dir, Z + "_" + (TX0 + tx) + "_" + (TY0 + ty) + ".png"))) {
        var r = new Rectangle(0, 0, 256, 256); var d = b.LockBits(r, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        var px = new byte[256 * 256 * 4]; Marshal.Copy(d.Scan0, px, 0, px.Length); b.UnlockBits(d);
        for (int y = 0; y < 256; y++) for (int x = 0; x < 256; x++) { int i = (y * 256 + x) * 4; // BGRA
          E[(ty * 256 + y) * FW + tx * 256 + x] = px[i + 2] * 256.0 + px[i + 1] + px[i] / 256.0 - 32768; }
      }
    }
    Func<double, double> mx = lon => (lon + 180) / 360 * NW - TX0 * 256;
    Func<double, double> my = lat => { double s = Math.Sin(lat * Math.PI / 180); return (0.5 - Math.Log((1 + s) / (1 - s)) / (4 * Math.PI)) * NW - TY0 * 256; };
    int X0 = (int)Math.Floor(mx(28.84)), Y0 = (int)Math.Floor(my(-1.0)), w = (int)Math.Ceiling(mx(30.93)) - X0, h = (int)Math.Ceiling(my(-2.9)) - Y0;
    var C = new double[w * h]; for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) C[y * w + x] = E[(y + Y0) * FW + x + X0];
    // open water: 5x5 windows that are flat to within 0.6 m (as in prototypes/zoom-flow.html)
    var water = new bool[w * h];
    for (int y = 2; y < h - 2; y++) for (int x = 2; x < w - 2; x++) { double lo = 1e9, hi = -1e9;
      for (int dy = -2; dy <= 2; dy++) for (int dx = -2; dx <= 2; dx++) { double v = C[(y + dy) * w + x + dx]; if (v < lo) lo = v; if (v > hi) hi = v; }
      if (hi - lo < 0.6) for (int dy = -2; dy <= 2; dy++) for (int dx = -2; dx <= 2; dx++) water[(y + dy) * w + x + dx] = true; }
    // smooth: box blur radius 2, three passes (as the prototype did at run time)
    var a = (double[])C.Clone(); var t = new double[w * h];
    for (int it = 0; it < 3; it++) {
      for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { double s = 0; int c = 0; for (int d = -2; d <= 2; d++) { int xx = x + d; if (xx >= 0 && xx < w) { s += a[y * w + xx]; c++; } } t[y * w + x] = s / c; }
      for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { double s = 0; int c = 0; for (int d = -2; d <= 2; d++) { int yy = y + d; if (yy >= 0 && yy < h) { s += t[yy * w + x]; c++; } } a[y * w + x] = s / c; }
    }
    int ow = (w + 1) / 2, oh = (h + 1) / 2; int stride = (ow + 3) & ~3; var o = new byte[stride * oh]; double emin = 1e9, emax = -1e9;
    for (int y = 0; y < oh; y++) for (int x = 0; x < ow; x++) {
      double s = 0; int c = 0, wc = 0; for (int dy = 0; dy < 2; dy++) for (int dx = 0; dx < 2; dx++) { int xx = 2 * x + dx, yy = 2 * y + dy; if (xx < w && yy < h) { s += a[yy * w + xx]; c++; if (water[yy * w + xx]) wc++; } }
      double e = s / c; if (e < emin) emin = e; if (e > emax) emax = e;
      o[y * stride + x] = wc * 2 >= c ? (byte)0 : (byte)Math.Max(1, Math.Min(255, 1 + Math.Round((e - 900) / 16)));
    }
    using (var bmp = new Bitmap(ow, oh, PixelFormat.Format8bppIndexed)) {
      var pal = bmp.Palette; for (int i = 0; i < 256; i++) pal.Entries[i] = Color.FromArgb(i, i, i); bmp.Palette = pal;
      var d = bmp.LockBits(new Rectangle(0, 0, ow, oh), ImageLockMode.WriteOnly, PixelFormat.Format8bppIndexed);
      for (int y = 0; y < oh; y++) Marshal.Copy(o, y * stride, d.Scan0 + y * d.Stride, ow); bmp.UnlockBits(d); bmp.Save(outPath, ImageFormat.Png);
    }
    // keep only IHDR, PLTE, IDAT and IEND: no sRGB/gAMA chunks, so browsers read the grey values back unchanged
    var src = System.IO.File.ReadAllBytes(outPath); var ms = new System.IO.MemoryStream(); ms.Write(src, 0, 8);
    for (int p = 8; p < src.Length; ) { int len = (src[p] << 24) | (src[p + 1] << 16) | (src[p + 2] << 8) | src[p + 3]; string type = System.Text.Encoding.ASCII.GetString(src, p + 4, 4);
      if (type == "IHDR" || type == "PLTE" || type == "IDAT" || type == "IEND") ms.Write(src, p, len + 12); p += len + 12; }
    System.IO.File.WriteAllBytes(outPath, ms.ToArray());
    return "X0=" + X0 + " Y0=" + Y0 + " w=" + w + " h=" + h + " out=" + ow + "x" + oh + " elev " + Math.Round(emin) + ".." + Math.Round(emax);
  }
}
'@
$root = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $PSScriptRoot))
[Bake]::Run((Join-Path $root 'assets/data/terrain-rwanda'), (Join-Path $root 'assets/data/rwanda-elev.png'))
