// Major oceans, seas, gulfs, straits with center coords and bounding boxes
export const WATER_BODIES = [
  // Oceans
  { id: 'pacific', name: 'Pacific Ocean', type: 'ocean', lat: 0, lng: -160, bbox: { minLat: -75, maxLat: 65, minLng: 100, maxLng: -70 }, area: '165,250,000 km²', avgDepth: '4,028 m', maxDepth: '10,935 m (Mariana Trench)', color: '#0077b6' },
  { id: 'atlantic', name: 'Atlantic Ocean', type: 'ocean', lat: 0, lng: -30, bbox: { minLat: -60, maxLat: 65, minLng: -80, maxLng: 20 }, area: '106,460,000 km²', avgDepth: '3,332 m', maxDepth: '8,376 m (Puerto Rico Trench)', color: '#0096c7' },
  { id: 'indian', name: 'Indian Ocean', type: 'ocean', lat: -20, lng: 80, bbox: { minLat: -60, maxLat: 25, minLng: 20, maxLng: 115 }, area: '70,560,000 km²', avgDepth: '3,741 m', maxDepth: '7,258 m (Java Trench)', color: '#00b4d8' },
  { id: 'arctic', name: 'Arctic Ocean', type: 'ocean', lat: 85, lng: 0, bbox: { minLat: 66, maxLat: 90, minLng: -180, maxLng: 180 }, area: '14,060,000 km²', avgDepth: '1,205 m', maxDepth: '5,502 m (Molloy Deep)', color: '#90e0ef' },
  { id: 'southern', name: 'Southern Ocean', type: 'ocean', lat: -65, lng: 0, bbox: { minLat: -80, maxLat: -60, minLng: -180, maxLng: 180 }, area: '21,960,000 km²', avgDepth: '3,270 m', maxDepth: '7,235 m (South Sandwich Trench)', color: '#caf0f8' },

  // Major Seas
  { id: 'mediterranean', name: 'Mediterranean Sea', type: 'sea', lat: 35, lng: 15, bbox: { minLat: 30, maxLat: 46, minLng: -6, maxLng: 37 }, area: '2,500,000 km²', avgDepth: '1,500 m', maxDepth: '5,267 m', color: '#023e8a' },
  { id: 'caribbean', name: 'Caribbean Sea', type: 'sea', lat: 15, lng: -75, bbox: { minLat: 9, maxLat: 23, minLng: -88, maxLng: -60 }, area: '2,754,000 km²', avgDepth: '2,200 m', maxDepth: '7,686 m', color: '#0077b6' },
  { id: 'south_china', name: 'South China Sea', type: 'sea', lat: 12, lng: 114, bbox: { minLat: 0, maxLat: 25, minLng: 99, maxLng: 125 }, area: '3,500,000 km²', avgDepth: '1,212 m', maxDepth: '5,560 m', color: '#0096c7' },
  { id: 'bering', name: 'Bering Sea', type: 'sea', lat: 57, lng: -175, bbox: { minLat: 51, maxLat: 66, minLng: 160, maxLng: -157 }, area: '2,291,900 km²', avgDepth: '1,640 m', maxDepth: '4,773 m', color: '#48cae4' },
  { id: 'north', name: 'North Sea', type: 'sea', lat: 56, lng: 4, bbox: { minLat: 51, maxLat: 62, minLng: -2, maxLng: 12 }, area: '570,000 km²', avgDepth: '95 m', maxDepth: '700 m', color: '#0096c7' },
  { id: 'red', name: 'Red Sea', type: 'sea', lat: 20, lng: 38, bbox: { minLat: 12, maxLat: 30, minLng: 32, maxLng: 44 }, area: '438,000 km²', avgDepth: '490 m', maxDepth: '3,040 m', color: '#c1121f' },
  { id: 'arabian', name: 'Arabian Sea', type: 'sea', lat: 15, lng: 65, bbox: { minLat: 5, maxLat: 26, minLng: 50, maxLng: 78 }, area: '3,862,000 km²', avgDepth: '2,734 m', maxDepth: '5,803 m', color: '#0077b6' },
  { id: 'bay_of_bengal', name: 'Bay of Bengal', type: 'sea', lat: 15, lng: 88, bbox: { minLat: 5, maxLat: 24, minLng: 80, maxLng: 100 }, area: '2,173,000 km²', avgDepth: '2,600 m', maxDepth: '4,694 m', color: '#0096c7' },
  { id: 'coral', name: 'Coral Sea', type: 'sea', lat: -18, lng: 152, bbox: { minLat: -30, maxLat: -10, minLng: 142, maxLng: 170 }, area: '4,791,000 km²', avgDepth: '2,394 m', maxDepth: '9,174 m', color: '#00b4d8' },
  { id: 'black', name: 'Black Sea', type: 'sea', lat: 43, lng: 34, bbox: { minLat: 40, maxLat: 47, minLng: 27, maxLng: 42 }, area: '436,400 km²', avgDepth: '1,253 m', maxDepth: '2,212 m', color: '#023e8a' },
  { id: 'caspian', name: 'Caspian Sea', type: 'sea', lat: 42, lng: 51, bbox: { minLat: 36, maxLat: 47, minLng: 49, maxLng: 55 }, area: '371,000 km²', avgDepth: '211 m', maxDepth: '1,025 m', color: '#48cae4' },
  { id: 'east_china', name: 'East China Sea', type: 'sea', lat: 28, lng: 124, bbox: { minLat: 23, maxLat: 34, minLng: 117, maxLng: 131 }, area: '1,249,000 km²', avgDepth: '340 m', maxDepth: '2,717 m', color: '#0096c7' },
  { id: 'sea_of_japan', name: 'Sea of Japan', type: 'sea', lat: 40, lng: 134, bbox: { minLat: 34, maxLat: 48, minLng: 127, maxLng: 142 }, area: '978,000 km²', avgDepth: '1,752 m', maxDepth: '3,742 m', color: '#0077b6' },
  { id: 'norwegian', name: 'Norwegian Sea', type: 'sea', lat: 68, lng: 2, bbox: { minLat: 62, maxLat: 75, minLng: -15, maxLng: 20 }, area: '1,383,000 km²', avgDepth: '1,638 m', maxDepth: '3,970 m', color: '#90e0ef' },
  { id: 'barents', name: 'Barents Sea', type: 'sea', lat: 74, lng: 40, bbox: { minLat: 66, maxLat: 81, minLng: 15, maxLng: 65 }, area: '1,400,000 km²', avgDepth: '230 m', maxDepth: '600 m', color: '#caf0f8' },
  { id: 'andaman', name: 'Andaman Sea', type: 'sea', lat: 11, lng: 97, bbox: { minLat: 5, maxLat: 18, minLng: 92, maxLng: 101 }, area: '797,700 km²', avgDepth: '1,096 m', maxDepth: '4,200 m', color: '#00b4d8' },
  { id: 'java', name: 'Java Sea', type: 'sea', lat: -5, lng: 111, bbox: { minLat: -9, maxLat: -1, minLng: 105, maxLng: 120 }, area: '320,000 km²', avgDepth: '46 m', maxDepth: '1,272 m', color: '#48cae4' },
  { id: 'timor', name: 'Timor Sea', type: 'sea', lat: -11, lng: 128, bbox: { minLat: -15, maxLat: -8, minLng: 122, maxLng: 135 }, area: '615,000 km²', avgDepth: '406 m', maxDepth: '3,310 m', color: '#0096c7' },
  { id: 'tasman', name: 'Tasman Sea', type: 'sea', lat: -38, lng: 160, bbox: { minLat: -50, maxLat: -28, minLng: 148, maxLng: 175 }, area: '2,300,000 km²', avgDepth: '2,800 m', maxDepth: '5,943 m', color: '#0077b6' },
  { id: 'okhotsk', name: 'Sea of Okhotsk', type: 'sea', lat: 55, lng: 150, bbox: { minLat: 44, maxLat: 63, minLng: 135, maxLng: 163 }, area: '1,583,000 km²', avgDepth: '838 m', maxDepth: '3,372 m', color: '#90e0ef' },
  { id: 'persian_gulf', name: 'Persian Gulf', type: 'gulf', lat: 27, lng: 51, bbox: { minLat: 23, maxLat: 30, minLng: 47, maxLng: 57 }, area: '251,000 km²', avgDepth: '50 m', maxDepth: '90 m', color: '#fb8500' },
  { id: 'gulf_mexico', name: 'Gulf of Mexico', type: 'gulf', lat: 25, lng: -90, bbox: { minLat: 18, maxLat: 30, minLng: -98, maxLng: -80 }, area: '1,550,000 km²', avgDepth: '1,615 m', maxDepth: '4,384 m', color: '#0096c7' },
  { id: 'hudson', name: 'Hudson Bay', type: 'bay', lat: 60, lng: -85, bbox: { minLat: 51, maxLat: 67, minLng: -96, maxLng: -76 }, area: '1,230,000 km²', avgDepth: '149 m', maxDepth: '270 m', color: '#90e0ef' },
  { id: 'bengal', name: 'Gulf of Guinea', type: 'gulf', lat: 3, lng: 3, bbox: { minLat: -5, maxLat: 10, minLng: -5, maxLng: 10 }, area: '2,350,000 km²', avgDepth: '2,600 m', maxDepth: '6,363 m', color: '#00b4d8' },
];

export function getBodyByLatLng(lat, lng) {
  // Simple point-in-bbox check — returns most specific (smallest area) match
  const matches = WATER_BODIES.filter((b) => {
    const { minLat, maxLat, minLng, maxLng } = b.bbox;
    // Handle wrap-around for Pacific
    if (minLng > maxLng) {
      return lat >= minLat && lat <= maxLat && (lng >= minLng || lng <= maxLng);
    }
    return lat >= minLat && lat <= maxLat && lng >= minLng && lng <= maxLng;
  });
  if (!matches.length) return null;
  // Return smallest bounding area
  return matches.sort((a, b) => {
    const areaA = Math.abs(a.bbox.maxLat - a.bbox.minLat) * Math.abs(a.bbox.maxLng - a.bbox.minLng);
    const areaB = Math.abs(b.bbox.maxLat - b.bbox.minLat) * Math.abs(b.bbox.maxLng - b.bbox.minLng);
    return areaA - areaB;
  })[0];
}

// Returns appropriate globe altitude for a water body based on its bbox size
export function getZoomAltitude(body) {
  if (!body?.bbox) return 1.0;
  const latSpan = Math.abs(body.bbox.maxLat - body.bbox.minLat);
  const lngSpan = Math.abs(body.bbox.maxLng - body.bbox.minLng);
  const maxSpan = Math.max(latSpan, lngSpan);
  if (maxSpan < 12)  return 0.22;   // tiny seas (Black Sea, Caspian)
  if (maxSpan < 20)  return 0.30;   // North Sea, Red Sea
  if (maxSpan < 35)  return 0.42;   // Mediterranean, Persian Gulf
  if (maxSpan < 55)  return 0.60;   // Arabian Sea, Bering Sea
  if (maxSpan < 85)  return 0.90;   // large seas
  if (maxSpan < 130) return 1.40;   // small oceans (Arctic, Southern)
  return 1.80;                       // major oceans
}
