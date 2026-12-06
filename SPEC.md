# Kurinda website spec

## Message
Satellites see the big picture but revisit every few days. Flash floods and landslides happen in hours.
Kurinda builds low-cost (target under $80 a node), open-source ground sensors that fill that gap and feed existing systems. Rwanda is the first case study.
Sources: RSA overview (1 Dec 2026), STFC application, IAC 2025 and 2026 papers (assets/papers/).

## Structure
One page, one fixed scene. The camera zooms in from orbit to the sensors on the ground (Our work), then back out (Our plan, Our team, Work with us).
Scroll, Next/Back, arrow keys or the nav move it. An altitude readout falls to 0 m at the sensors, then climbs again on the way out.
Nav, in camera order: Our work, Our plan, Our team, Work with us (shows info@kurinda.space). One idea and one short paragraph per stop; depth goes behind links (papers, PCB repo), not extra pages.

0. Orbit: one-line mission statement saying who we are and what we ask of partners. TODO: wording and the specific ask.
1. Earth: where we met and where the research went, as a route with each stop linking its paper:
   - ISU Space Studies Program 2025, Seoul, Republic of Korea (team project; case studies in Rwanda and Korea; ISU-paper-summary-2025.pdf)
   - 76th IAC, Sydney, 29 Sep-3 Oct 2025 (the ISU team paper, about 45 authors; IAC-paper-2025.pdf)
   - 77th IAC, Antalya, Turkey, 5-9 Oct 2026 (Kurinda's own paper, 7 authors; IAC-paper-2026.pdf)
   Satellites on orbit lines. No team locations here (they belong to Our team).
2. Rwanda: follow one satellite pass; a clock spins to the next pass; a flash flood or landslide happens in between. Text: the revisit gap, link to the IAC26 paper. Claim only the time gap (radar sees through cloud). The IAC26 paper title says "warning system"; the site text never does.
3. Catchment: sensor nodes linked to a ground station catch the same event. Text: measures soil moisture, ground movement, temperature, humidity; solar, local storage, LoRa planned. Link github.com/ds2713/ProjectKurinda_PCB.
4. Our plan (zoom out): a map framing the UK and Rwanda, with the milestones placed on it: Dec 2026 spec, Jan 2027 modular V1.5, Feb V2 and ground station, Mar testing at Magdrive (Harwell, UK) and open release, then field-trial planning in Rwanda. Partners placeholder ("Partnerships in progress").
5. Our team (zoom out): world map marking where each team member is based, with team cards.
6. Work with us: world map gently shading regions with the same gap (floods and landslides faster than satellite revisits). Data must come from a cited published dataset or our papers. Calm shading only: no pings or alert-like motion. Worded as "places with the same gap", not expansion plans. Final CTA: email info@kurinda.space.

## Look
Analog print, not space-startup: earth tones, texture, depth. References: Scott Reinhard's relief-shaded survey maps, newspaper design, NASA JPL "Visions of the Future" posters, Practical Action (punchy, simple).
Logo colours (blue, yellow, green) as accents on an earth-toned base. Own font still to choose.
Five directions in prototypes/moodboard.html, each showing the globe (stop 1) and Rwanda (stop 2): survey sheet, field bulletin, expedition poster, cardboard contour (can later be built as a physical model and photographed), paper diorama (poster composition in card: real terrain cut into layered flats).
Real photos all get the same treatment. Never place sensor photos so they imply the sensor is deployed in Rwanda. Keep scenes swappable (physical cardboard or clay later).

## Data
assets/data/world-50m.js: Natural Earth 1:50m countries (public domain).
assets/data/terrain-rwanda/: Terrain Tiles elevation for Rwanda (attribution required, see its README).

## TODO
Exact Sentinel-1 revisit over Rwanda compared to google maps satellite, flyover or lidar imagery. Mission line and the partner ask. Source dataset for the "same gap" map. Team locations. Real or generic catchment. Team photos and one-line bios. Vector logo and font. Source and licence of assets/img/study-areas.png (it is a generic satellite picture, not a map of study areas).
