# Kurinda website

Static site for kurinda.space. Audience: potential partners. One goal: they email info@kurinda.space.
Full brief in SPEC.md. Read only the parts your task needs.

## Rules
- Work on branch `redesign`. Never push to `main`. Never edit `CNAME`.
- Plain HTML/CSS/JS. No build step, no framework. One small CDN library only if justified.
- No 3D model files: SVG or canvas. First screen under ~1.5 MB on a phone. Images WebP, lazy-loaded.
- Mobile first. Check at 375, 768 and 1440 px. Respect prefers-reduced-motion.
- All text lives in content/story.json and is also rendered as real HTML (text fallback).
- Only claims from the sources in SPEC.md. Never promise warnings, alerts, real-time data or an end-to-end system. Unknowns are marked TODO.
- At the end of each stage, STOP and report: screenshots, page weight, TODO list.

## Layout
index.html, css/, js/scene.js, js/levels/, content/story.json, assets/img/, assets/papers/, prototypes/ (temporary)