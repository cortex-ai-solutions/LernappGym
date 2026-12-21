// Bilder der 3D-Ansichten (Solar System Scope, CC BY 4.0). Die Einzeldatei ersetzt sie durch Data-URIs.
export const TEXTUREN = {
  tag: 'texturen/2k_earth_daymap.jpg', nacht: 'texturen/2k_earth_nightmap.jpg',
  sterne: 'texturen/2k_stars_milky_way.jpg', sonne: 'texturen/2k_sun.jpg', mond: 'texturen/2k_moon.jpg',
};

export function webglDa() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; }
}

export const wenigerBewegung = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
