# Solvane

Scroll-told real estate concept site. One June day in one ocean house, from 05:06 to 22:18.

- `index.html` the day (home), `houses.html` all twelve, `house.html#house-7` any single house, `place.html` the setting
- `js/data.js` every house, price, room and floor plan. Change this file to reuse the site for a real project.
- `js/core.js` sun maths, day ruler, film player, floor plan, visit form. `js/light.js` WebGL light. `js/home.js` home page.
- `assets/film` film frames, `assets/img` stills. All made with Google Flow.
- No build step. Serve the folder with any static host. Libraries: GSAP, ScrollTrigger, Lenis (in `lib/`). Typeface: Mona Sans (OFL).

Solvane is fictional. The visit form validates but sends nothing: connect it in `visit()` in `js/core.js`.
