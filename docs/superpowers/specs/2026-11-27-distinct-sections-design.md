# Distinct section layouts (Projects, Skills, Architecture, Contact)

## Intent
Every section used the same "big title + ruled list" form and read as one
repeated block. Each section gets its own scroll or interaction form, chosen
from motion.dev patterns, without copying portfolio-gos and without
repeating the pinned horizontal scroll already used by Experience and Stats.

## Approaches considered (user picked all of the ★ options)
- Projects: ★ sticky stacking cards with screenshots / list with a cursor-follow preview.
- Skills: ★ scroll-linked giant text rows, alternating direction / filterable grid with layout animation.
- Architecture: ★ sticky diagram + steps advanced by scroll (scrollytelling) / per-step clip reveal.
- Contact: ★ word-by-word headline reveal + magnetic email CTA / curtain footer reveal.

## Design
- **Projects:** projects with a screenshot become full cards that stick and
  stack. Covered cards scale down slightly, driven by one `useScroll` on the
  stack. Projects without an image (starter kits) follow as compact rows.
  Clicking opens the existing ProjectPanel. Category tabs are removed.
- **Skills:** four rows of oversized tool names, solid and outline words
  alternating. Each row's x position is tied to section scroll progress, with
  alternate rows moving in opposite directions. It costs nothing when idle;
  no rAF loop, no paid Motion+ Ticker.
- **Architecture:** the diagram panel is sticky (beside the steps on desktop,
  on top on mobile). Scroll progress selects the active step (01–04) and
  fills a progress bar. Only the active diagram is mounted.
- **Contact:** headline words rise from a mask once when the section enters
  view. The big mailto link drifts toward the pointer, with fine pointers
  only. The non-functional message form stays removed.

## Constraints
- Use framer-motion (already installed). Animate transform and opacity only.
- With reduced motion: no scale, no drift, no reveal; content shows statically.
- The particle field is dimmed further behind Skills.
- Stats shows experience as "2 years 11 months", never a decimal.
