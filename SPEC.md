# Kurinda website spec

## Message
Satellites see the big picture but revisit every few days. Flash floods and landslides happen in hours.
Kurinda builds low-cost (target under $80 a node), open-source ground sensors that fill that gap and feed existing systems. Rwanda is the first case study.
Sources: RSA overview (1 Dec 2026), STFC application, IAC 2025 and 2026 papers (assets/papers/).

## Structure
One fixed scene. Scroll, Next/Back, arrow keys or the nav move the camera through four levels.
Nav, in zoom order: Our work (levels 1-3), Our plan (level 4 timeline), Our team (level 4 team cards), Work with us (shows info@kurinda.space).

1. Earth: globe, satellites on orbit lines, dots for ISU 2025 South Korea (where we met), team locations, IAC events. Text: our story.
2. Rwanda: follow one satellite pass; a clock spins to the next pass; a flash flood or landslide happens in between. Text: the revisit gap, link to the IAC26 paper. Claim only the time gap (radar sees through cloud).
3. Catchment: sensor nodes linked to a ground station catch the same event. Text: measures soil moisture, ground movement, temperature, humidity; solar, local storage, LoRa planned. Link github.com/ds2713/ProjectKurinda_PCB.
4. Ground: people around the network. Timeline: Dec 2026 spec, Jan 2027 modular V1.5, Feb V2 and ground station, Mar testing at Magdrive (Harwell) and open release, then field-trial planning in Rwanda. Partners placeholder ("Partnerships in progress"). Team cards. Final CTA: email info@kurinda.space.

## Look
ICEYE-style 2D: clean maps, thin glowing orbits, coverage swaths, line sketches on the ground. One palette and line weight.
Real photos appear as callouts, all with the same treatment. Keep scenes swappable (possible claymation later).

## TODO
Exact Sentinel-1 revisit over Rwanda compared to google maps satellite, flyover or lidar imagery. Real or generic catchment. Team photos and one-line bios.