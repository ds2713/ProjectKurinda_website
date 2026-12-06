# World elevation tiles

Zoom-2 tiles (x 0-3, y 0-3), the whole world in Web Mercator to about 85° N/S, in Terrarium encoding:
elevation in metres = (R * 256 + G + B / 256) - 32768.

Source: Terrain Tiles on AWS Open Data (s3.amazonaws.com/elevation-tiles-prod/terrarium), downloaded 2026-12-06.
Attribution required. Built from public sources including SRTM (NASA/USGS) and ETOPO1;
see https://github.com/tilezen/joerd/blob/master/docs/attribution.md for the full list.

For the real site, bake these into one small equirectangular image instead of loading 16 tiles.
