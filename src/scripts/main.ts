/**
 * Two builds of the same page, chosen once at load. The light one (phones, tablets, any touch device) never
 * downloads GSAP, Lenis or the WebGL renderer: native scrolling, small canvases, CSS for everything else.
 */
const lite = matchMedia('(max-width: 1024px), (hover: none) and (pointer: coarse)').matches;
if (lite) import('./lite');
else import('./desktop');
