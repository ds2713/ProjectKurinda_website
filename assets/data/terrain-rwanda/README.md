# Rwanda elevation tiles

Zoom-9 tiles (x 297-299, y 257-260) covering Rwanda, in Terrarium encoding:
elevation in metres = (R * 256 + G + B / 256) - 32768.

Source: Terrain Tiles on AWS Open Data (s3.amazonaws.com/elevation-tiles-prod/terrarium), downloaded 2026-12-06.
Attribution required. Built from public sources including SRTM (NASA/USGS) and ETOPO1;
see https://github.com/tilezen/joerd/blob/master/docs/attribution.md for the full list.

## Baked for the site

The site does not load these tiles. `bake.ps1` (Windows PowerShell, run from the repo root) turns them into
one grey PNG, `assets/data/rwanda-elev.png` (about 63 KB), which stop 2 loads only once the visitor moves past the first screen.
It crops to 28.84-30.93 E, 1.0-2.9 S (zoom-9 pixels x 4-766, y 108-801 from tile 297/257), smooths
(box blur radius 2, three passes), halves to 381 x 347 and stores each pixel as
0 = open water, otherwise 1 + (elevation - 900 m) / 16 m.
The same attribution applies to the baked image.
