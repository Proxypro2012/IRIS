/**
 * Historically significant US disaster zone coordinates rendered as pulsing
 * incident markers on the hero globe. type drives marker color.
 */
export interface DisasterZone {
  lat: number;
  lng: number;
  type: 'quake' | 'fire' | 'storm' | 'flood';
}

export const DISASTER_ZONES: DisasterZone[] = [
  { lat: 34.05, lng: -118.24, type: 'quake' }, // Northridge, LA
  { lat: 37.77, lng: -122.42, type: 'quake' }, // Loma Prieta, SF
  { lat: 61.22, lng: -149.9, type: 'quake' },  // 1964 Anchorage
  { lat: 47.61, lng: -122.33, type: 'quake' }, // Nisqually, Seattle
  { lat: 36.17, lng: -89.59, type: 'quake' },  // New Madrid
  { lat: 33.42, lng: -116.97, type: 'quake' }, // Southern San Andreas
  { lat: 40.71, lng: -124.21, type: 'quake' }, // Cape Mendocino
  { lat: 38.6, lng: -90.2, type: 'quake' },    // St. Louis (NMSZ)
  { lat: 32.72, lng: -117.16, type: 'quake' }, // Rose Canyon, San Diego
  { lat: 44.06, lng: -121.31, type: 'quake' }, // Cascadia inland
  { lat: 38.58, lng: -121.49, type: 'flood' }, // Sacramento delta
  { lat: 29.95, lng: -90.07, type: 'flood' },  // Katrina, New Orleans
  { lat: 29.76, lng: -95.37, type: 'flood' },  // Harvey, Houston
  { lat: 41.26, lng: -95.93, type: 'flood' },  // Missouri River, Omaha
  { lat: 30.45, lng: -91.19, type: 'flood' },  // Baton Rouge 2016
  { lat: 35.15, lng: -90.05, type: 'flood' },  // Memphis riverine
  { lat: 40.8, lng: -96.68, type: 'flood' },   // Lincoln NE
  { lat: 42.33, lng: -83.05, type: 'flood' },  // Detroit urban flood
  { lat: 38.25, lng: -122.04, type: 'fire' },  // North Bay fires
  { lat: 39.76, lng: -121.62, type: 'fire' },  // Camp Fire, Paradise
  { lat: 34.2, lng: -118.53, type: 'fire' },   // Woolsey
  { lat: 45.37, lng: -121.7, type: 'fire' },   // Oregon Cascades
  { lat: 39.09, lng: -120.03, type: 'fire' },  // Tahoe / Caldor
  { lat: 33.35, lng: -116.86, type: 'fire' },  // Cleveland NF
  { lat: 47.04, lng: -120.51, type: 'fire' },  // Central WA
  { lat: 35.22, lng: -111.66, type: 'fire' },  // Flagstaff
  { lat: 40.02, lng: -105.27, type: 'fire' },  // Boulder / Marshall
  { lat: 43.6, lng: -116.2, type: 'fire' },    // Boise foothills
  { lat: 25.76, lng: -80.19, type: 'storm' },  // Andrew, Miami
  { lat: 27.95, lng: -82.46, type: 'storm' },  // Tampa Bay
  { lat: 30.69, lng: -88.04, type: 'storm' },  // Mobile
  { lat: 32.78, lng: -79.93, type: 'storm' },  // Hugo, Charleston
  { lat: 35.47, lng: -97.52, type: 'storm' },  // Moore OK tornadoes
  { lat: 37.69, lng: -97.34, type: 'storm' },  // Wichita
  { lat: 33.52, lng: -86.81, type: 'storm' },  // Tuscaloosa-Birmingham
  { lat: 36.16, lng: -86.78, type: 'storm' },  // Nashville tornado
  { lat: 41.88, lng: -87.63, type: 'storm' },  // Chicago derecho
  { lat: 39.1, lng: -94.58, type: 'storm' },   // Kansas City
  { lat: 18.22, lng: -66.59, type: 'storm' },  // Maria, Puerto Rico
  { lat: 21.31, lng: -157.86, type: 'storm' }, // Honolulu / Iniki
];
