# Kurinda website spec

## Message
Satellites see the big picture but revisit every few days. Flash floods and landslides happen in hours.
Kurinda builds low-cost (target under $80 a node), open-source ground sensors that fill that gap and feed existing systems. Rwanda is the first case study.
Sources: RSA overview (1 Dec 2026, the latest truth where sources differ), STFC application, IAC 2025 and 2026 papers (assets/papers/). All site text is in content/story.json.

## Structure
One page, one fixed scene. The camera zooms in from orbit to the sensors on the ground (Our work), then back out (Our plan, Our team, Work with us).
Scroll, Next/Back, arrow keys or the nav move it. An altitude readout falls to 0 m at the sensors, then climbs again on the way out.
Chosen: the zoom flow in prototypes/zoom-flow.html, but stepped like the Stage 0 prototypes, not tied to scroll position. One wheel notch, swipe, key press or click moves exactly one stop: the camera flies there in a timed move (about 1.2 to 1.6 s) and catches on the stop. Input during a move, and trackpad momentum after it, is ignored, so one flick never skips a stop. The old stop's paper card peels off and the new one is taped on. A card taller than the space scrolls inside itself first. Each view is drawn once as a card picture and the camera scales between them around a shared point (Rwanda, or the catchment), cross-fading where one picture gives way to the next: small globe, globe, Africa, East Africa, Rwanda, catchment, then back out through Rwanda to the UK-Rwanda map and the world map. Only small live parts (satellites, tracks, clouds, nodes) are redrawn each frame.
Nav, in camera order: Our work, Our plan, Our team, Work with us (shows info@kurinda.space). Our work opens a small menu: its stops, plus "Papers and hardware". One idea and one short paragraph per stop; depth goes behind links (papers, PCB repo), not extra pages.

0. Orbit: one-line mission statement and the ask ("partners who know the ground"), drafted from the RSA overview in Stage 1.
1. Earth, "The big picture": the card globe with Rwanda pinned, one satellite going smoothly round one near-polar wire orbit over Rwanda, pencilling the strip it images, which fades behind it. Nothing switches or resets (the Stage 1 version that switched orbits each pass to show Earth turning was dropped as jumpy). Text: what satellites see well, and that each pass images one strip. The revisit gap itself is told on stop 2. No papers and no team locations here.
2. Rwanda, "Between passes": Rwanda in stacked card on a flat card map of the region, playing a calm loop labelled ILLUSTRATION: a satellite passes and leaves its imaged strip; paper clouds and rain move over the western hills; a "flash flood or landslide · hours" pin appears and is "over before the next pass"; the next pass comes about five days later (Sentinel-1, IAC 2026 paper, Table 1 and Section 2.3). Proposed: outline the Nyabarongo catchment (northwest Rwanda, where the paper's flood-susceptibility model ran) on the map; needs a catchment boundary dataset, ask before downloading. A clock tag and the time strip on the card follow the loop. Text: the revisit gap. Cites the IAC 2026 paper (Kurinda's own, 77th IAC, Antalya) and the ISU Space Studies Program 2025 team project (Seoul, Republic of Korea; case studies in Rwanda and Korea). Claim only the time gap (radar sees through cloud). The IAC26 paper title says "warning system"; the site text never does.
3. Catchment, "Sensors on the ground": stays a made-up valley (the paper's Nyabarongo catchment is a river basin of about 8,500 km2, too large to show nodes on one slope, and a named real hillside would imply a chosen site; none is chosen yet): cut in stacked card with a river, tilted to the viewer, labelled "diagram · not a deployment"; sensor nodes linked by radio to a ground station. A toggle shows three scales: Field trial (planned, 3 nodes on one slope), One catchment (illustration), Across Rwanda (illustration of scale, not a plan). Text: measures soil moisture, ground movement, temperature, humidity; solar, local storage, LoRa planned. Link github.com/ds2713/ProjectKurinda_PCB.
4. Our plan (zoom out): a map framing the UK and Rwanda, both raised, with a timeline beside it.
   So far: 2025 ISU Space Studies Program, Seoul (ISU-paper-summary-2025.pdf); 2025 76th IAC, Sydney, 29 Sep-3 Oct (the ISU team paper, about 45 authors; IAC-paper-2025.pdf); 2026 77th IAC, Antalya, 5-9 Oct (Kurinda's own paper, 7 authors; IAC-paper-2026.pdf).
   Next: Dec 2026 spec, Jan 2027 modular V1.5, Feb V2 and ground station, Mar testing at Magdrive (Harwell, UK) and open release, then field-trial planning in Rwanda. Partners placeholder ("Partnerships in progress").
5. Our team (zoom out): world map marking where each team member is based, with team cards. Team as in the RSA overview: Elizabeth Hyatt, Nick Parak, David Salmon, Chalisa Gier, Rebecca Carragher, Devin Karia. Last, greyed and thanked: Sandhra George, former member and co-author of the IAC 2026 paper. Not on the site: Georges Kwizera (an IAC 2026 co-author, our contact at the RSA).
6. Work with us: world map gently shading regions with the same gap (floods and landslides faster than satellite revisits). Data must come from a cited published dataset or our papers. Calm shading only: no pings or alert-like motion. Worded as "places with the same gap", not expansion plans. Final CTA: email info@kurinda.space.
Footer: "Papers and hardware" (the three PDFs and the PCB repo), contact, data credits. One step past stop 6 it slides up as a paper sheet; the nav menu also opens it. Without JavaScript, the cards and footer read as an ordinary long page.

## Look
Chosen: direction 04, cardboard contour, kept simple. Reference pages: prototypes/zoom-flow.html (structure, motion, drawing code) and prototypes/full-page.html (the same look as a long scroll; text fallback layout).
- Board: kraft card background with grain. Text on taped paper cards.
- Globe: a flat card disc, kraft land on blue card, thin dark wire orbits, a soft shadow. No borders, paint, materials, terrain or layered discs on the globe.
- Rwanda: real terrain cut in stacked card, one sheet per 250 m.
- Flat maps (stops 4 to 6): kraft land on blue card, country borders scored into the card (a light edge and a faint crease, not cut). Places that matter are raised pieces.
- Colour: kraft #c9a27a, board #b88f63 / #8f6b47, paper #f3ead7, ink #2a2118, sea #4f7f96, pin yellow #e3b62c, and a forest green accent #3b5230 (dark #2c3d24) for the nav bar, headings, links and card edges. Logo blue and yellow on the satellite.
- Type: Stardos Stencil for titles, Jost for body text, Courier Prime for labels and tags.
- Rejected, do not bring back: painted, felt/paper or terrain-shaded globes, layered or corrugated disc globes, hanging or mobile rigs, diorama sky backgrounds, survey sheet, field bulletin, expedition poster.
Real photos all get the same treatment. Never place sensor photos so they imply the sensor is deployed in Rwanda. Keep scenes swappable (physical cardboard model later).

## Data
assets/data/world-50m.js: Natural Earth 1:50m countries (public domain).
assets/data/terrain-rwanda/: Terrain Tiles elevation for Rwanda (attribution required, see its README).
Weight: the prototype loads about 1.9 MB before fonts (Rwanda tiles 0.97 MB, world-50m 0.76 MB). The site must bake the Rwanda tiles into one small image loaded after the first screen, and use lighter country data for the globe and world map (simplify world-50m, or Natural Earth 1:110m if a download is approved).
Unused, from rejected globe tests, delete in Stage 4 unless needed: assets/data/deserts-50m.js, assets/data/terrain-world/.

## TODO
Source dataset for the "same gap" map. Team locations. Team photos (current PNGs are 1.5-2.5 MB each; convert to WebP); one-line bios for Chalisa, Rebecca and Devin (the others are drafted from the STFC application, to confirm). Nyabarongo catchment boundary for stop 2. Vector logo. Legal name: Kurinda Ltd, UK company limited by guarantee (the Austrian association named in the IAC 2026 paper is outdated). Altitude values other than 0 m. Source and licence of assets/img/study-areas.png (it is a generic satellite picture, not a map of study areas).
