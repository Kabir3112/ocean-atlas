// A black-and-white map of land and water, from the same package as the globe's
// textures. The sea bounding boxes overlap plenty of land, so without it a click
// on the Sahara opened the Mediterranean.
const MASK_URL = 'https://unpkg.com/three-globe/example/img/earth-water.png';
const W = 1440;
const H = 720;

let pixels = null;
let loading = null;

// Resolves either way: without the map, everything simply counts as water.
export function loadWaterMask() {
  loading ??= new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = resolve;
    img.onload = () => {
      readPixels(img);
      resolve();
    };
    img.src = MASK_URL;
  });
  return loading;
}

function readPixels(img) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, W, H);
  pixels = ctx.getImageData(0, 0, W, H).data;
}

// False until the map has loaded: better to answer a stray click than ignore a
// good one.
export function isLand(lat, lng) {
  if (!pixels) return false;
  const x = Math.floor(((((lng + 180) % 360) + 360) % 360 / 360) * W);
  const y = Math.min(H - 1, Math.floor(((90 - lat) / 180) * H));
  return pixels[(y * W + x) * 4] < 128;
}
