# Solvane

Scroll-told real estate concept site. One June day in one ocean house, from 05:06 to 22:18.

- `index.html` the day (home), `houses.html` all twelve, `house.html#house-7` any single house, `place.html` the setting
- `js/data.js` every house, price, room and floor plan. Change this file to reuse the site for a real project.
- `js/core.js` sun maths, day ruler, film player, sun-reactive type, page transitions, visit form
- `js/light.js` WebGL light in the rooms and over the materials. `js/model.js` the 3D house, built from the plans in `data.js`
- `js/home.js` and `js/house.js` the scroll story of each page
- `assets/film` film frames, `assets/img` stills. All made with Google Flow.
- No build step. Serve the folder with any static host. Libraries in `lib/`: GSAP, ScrollTrigger, Lenis, three.js. Typeface: Mona Sans (OFL).

Solvane is fictional. The visit form validates but sends nothing: connect it in `visit()` in `js/core.js`.
