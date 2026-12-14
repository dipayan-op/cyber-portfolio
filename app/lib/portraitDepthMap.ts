export interface PortraitAssets {
  width: number;
  height: number;
  photoCanvas: HTMLCanvasElement;
  mapCanvas: HTMLCanvasElement;
  depthSampler: (u: number, v: number) => number;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Separable 1D box blur (O(N)) used for multi-pass Gaussian and guided filtering.
 */
function boxBlur(src: Float32Array, w: number, h: number, radius: number): Float32Array {
  const r = Math.max(1, Math.round(radius));
  const tmp = new Float32Array(w * h);
  const dst = new Float32Array(w * h);
  const inv = 1 / (2 * r + 1);

  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = 0;
    for (let k = -r; k <= r; k++) {
      const cx = k < 0 ? 0 : k >= w ? w - 1 : k;
      sum += src[row + cx];
    }
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum * inv;
      const xOut = x - r;
      const xIn = x + r + 1;
      sum -= src[row + (xOut < 0 ? 0 : xOut)];
      sum += src[row + (xIn >= w ? w - 1 : xIn)];
    }
  }

  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let k = -r; k <= r; k++) {
      const cy = k < 0 ? 0 : k >= h ? h - 1 : k;
      sum += tmp[cy * w + x];
    }
    for (let y = 0; y < h; y++) {
      dst[y * w + x] = sum * inv;
      const yOut = y - r;
      const yIn = y + r + 1;
      sum -= tmp[(yOut < 0 ? 0 : yOut) * w + x];
      sum += tmp[(yIn >= h ? h - 1 : yIn) * w + x];
    }
  }

  return dst;
}

function approxGaussian(src: Float32Array, w: number, h: number, sigma: number): Float32Array {
  const r = Math.max(1, Math.round((sigma * 1.15) / Math.sqrt(3)));
  let buf = boxBlur(src, w, h, r);
  buf = boxBlur(buf, w, h, r);
  return boxBlur(buf, w, h, r);
}

function pointyPinch(
  nx: number,
  ny: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  amp: number,
  sharpness = 2.2
): number {
  const dx = (nx - cx) / rx;
  const dy = (ny - cy) / ry;
  const d = Math.sqrt(dx * dx + dy * dy);
  return Math.exp(-d * sharpness) * amp;
}

interface PinchSpec {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  amp: number;
  sharpness: number;
}

function createMessyPinches(): PinchSpec[] {
  // Deterministic PRNG matching the sharp needle-spike + craggy trough profile
  let seed = 0x5f3759df;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const specs: PinchSpec[] = [];

  // 95 ultra-tight needle spikes (tall upward) and sharp narrow troughs (deep downward) across face & hair
  for (let i = 0; i < 95; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = Math.pow(rand(), 0.65);
    const cx = 0.5 + Math.cos(angle) * 0.2 * rad;
    const cy = 0.42 + Math.sin(angle) * 0.23 * rad;
    const isTallNeedle = rand() < 0.22;
    const isDeepTrough = !isTallNeedle && rand() < 0.36;

    const rx = isTallNeedle ? 0.0045 + rand() * 0.0055 : 0.006 + rand() * 0.011;
    const ry = isTallNeedle ? 0.0045 + rand() * 0.006 : 0.006 + rand() * 0.012;
    const amp = isTallNeedle
      ? 0.34 + rand() * 0.26
      : isDeepTrough
        ? -(0.2 + rand() * 0.24)
        : 0.12 + rand() * 0.18;
    const sharpness = isTallNeedle ? 3.2 + rand() * 1.4 : 2.6 + rand() * 1.4;
    specs.push({ cx, cy, rx, ry, amp, sharpness });
  }

  // 18 needle spikes & troughs across collar & upper chest
  for (let i = 0; i < 18; i++) {
    const cx = 0.26 + rand() * 0.48;
    const cy = 0.72 + rand() * 0.2;
    const rx = 0.007 + rand() * 0.013;
    const ry = 0.007 + rand() * 0.014;
    const amp = rand() < 0.35 ? -(0.14 + rand() * 0.18) : 0.16 + rand() * 0.22;
    specs.push({ cx, cy, rx, ry, amp, sharpness: 2.6 + rand() * 1.2 });
  }

  return specs;
}

function craggyNoise(nx: number, ny: number): number {
  const n1 = Math.sin(nx * 58.0 + Math.cos(ny * 47.0) * 2.4) * Math.cos(ny * 63.0 - nx * 19.0);
  const n2 = Math.sin(nx * 131.0 - ny * 97.0) * Math.cos(ny * 149.0 + nx * 83.0);
  const n3 = Math.sin(nx * 241.0 + ny * 211.0);
  return (n1 * 0.5 + n2 * 0.32 + n3 * 0.18) * 0.065;
}

const MESSY_PINCHES = createMessyPinches();

/**
 * Builds an exact 4:5 object-cover/object-top photo canvas and packed RGBA Reluma map
 * (R: normal.x, G: normal.y, B: cavity AO, A: messy pinched sculptural depth) from a studio portrait.
 */
export function buildPortraitAssets(img: HTMLImageElement, maxHeight = 900): PortraitAssets {
  const natW = img.naturalWidth || 1200;
  const natH = img.naturalHeight || 1599;
  const h = Math.max(100, Math.round(maxHeight));
  const w = Math.max(80, Math.round(h * 0.8));

  const photoCanvas = document.createElement("canvas");
  photoCanvas.width = w;
  photoCanvas.height = h;
  const pCtx = photoCanvas.getContext("2d", { willReadFrequently: true });
  if (!pCtx) {
    return {
      width: w,
      height: h,
      photoCanvas,
      mapCanvas: photoCanvas,
      depthSampler: () => 0.5,
    };
  }

  // Exact 4:5 object-cover object-top crop
  const targetRatio = w / h;
  const srcRatio = natW / natH;
  let sx = 0;
  let sw = natW;
  let sh = natH;
  if (srcRatio > targetRatio) {
    sw = natH * targetRatio;
    sx = (natW - sw) * 0.5;
  } else if (srcRatio < targetRatio) {
    sh = natW / targetRatio;
  }

  pCtx.drawImage(img, sx, 0, sw, sh, 0, 0, w, h);
  const pixels = pCtx.getImageData(0, 0, w, h).data;

  const sc = w / 720;
  const lumRaw = new Float32Array(w * h);
  const silhouetteRaw = new Float32Array(w * h);
  const reliefRaw = new Float32Array(w * h);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const idx = y * w + x;
      const p = idx * 4;

      const lum = (0.299 * pixels[p] + 0.587 * pixels[p + 1] + 0.114 * pixels[p + 2]) / 255;
      lumRaw[idx] = lum;

      // Smooth anatomical silhouette for head + hair + shoulders
      const hx = (nx - 0.5) / 0.27;
      const hy = (ny - 0.36) / 0.3;
      const headDist = Math.sqrt(hx * hx + hy * hy);
      const headMask = 1 - smoothstep(0.55, 1.05, headDist);

      // Interior facial core mask (tapers smoothly to 0 before outer silhouette so edges never tear)
      const fx = (nx - 0.5) / 0.185;
      const fy = (ny - 0.43) / 0.24;
      const faceCoreMask = 1 - smoothstep(0.4, 1.0, Math.sqrt(fx * fx + fy * fy));

      const tx = (nx - 0.5) / 0.54;
      const ty = (ny - 0.88) / 0.32;
      const torsoDist = Math.sqrt(tx * tx + ty * ty);
      const torsoMask = 1 - smoothstep(0.45, 1.02, torsoDist);

      const fgLum = smoothstep(0.05, 0.18, lum) * (1 - smoothstep(1.0, 1.35, headDist));
      silhouetteRaw[idx] = clamp01(Math.max(headMask, torsoMask * 0.92, fgLum * 0.95));

      // Needle-sharp messy spikes, deep troughs & craggy baseline noise
      const faceDome = Math.exp(-(headDist * headDist) * 1.45) * 0.12;
      let messySum = 0;
      if (faceCoreMask > 0.005 || torsoMask > 0.05) {
        for (let k = 0; k < MESSY_PINCHES.length; k++) {
          const sp = MESSY_PINCHES[k];
          if (Math.abs(nx - sp.cx) > sp.rx * 2.6 || Math.abs(ny - sp.cy) > sp.ry * 2.6) continue;
          messySum += pointyPinch(nx, ny, sp.cx, sp.cy, sp.rx, sp.ry, sp.amp, sp.sharpness);
        }
        messySum += craggyNoise(nx, ny);
      }

      const torsoBase = Math.exp(-(torsoDist * torsoDist) * 1.2) * 0.1 * torsoMask;
      const pinchMask = Math.max(faceCoreMask, torsoMask * 0.85);
      reliefRaw[idx] = faceDome + messySum * pinchMask + torsoBase;
    }
  }

  // Smooth outer silhouette strongly, while preserving raw needle-sharp spikes inside
  const smoothSilhouette = approxGaussian(silhouetteRaw, w, h, 8 * sc);
  const smoothLum = approxGaussian(lumRaw, w, h, 4.0 * sc);

  const depth = new Float32Array(w * h);
  for (let i = 0; i < depth.length; i++) {
    const baseHeight = smoothSilhouette[i] * 0.38;
    const formHeight = smoothSilhouette[i] * (reliefRaw[i] + smoothLum[i] * 0.07);
    depth[i] = clamp01(0.02 + baseHeight + formHeight * 0.78);
  }

  const ds = approxGaussian(depth, w, h, 3 * sc);
  const broad = approxGaussian(depth, w, h, 30 * sc);
  const mid = approxGaussian(depth, w, h, 9 * sc);

  const hf = new Float32Array(w * h);
  for (let i = 0; i < hf.length; i++) {
    hf[i] = clamp01(ds[i] + (ds[i] - broad[i]) * 0.7);
  }

  const mapCanvas = document.createElement("canvas");
  mapCanvas.width = w;
  mapCanvas.height = h;
  const mCtx = mapCanvas.getContext("2d");
  if (!mCtx) {
    return {
      width: w,
      height: h,
      photoCanvas,
      mapCanvas: photoCanvas,
      depthSampler: () => 0.5,
    };
  }

  const mapData = mCtx.createImageData(w, h);
  const out = mapData.data;
  const K = 8.5 * sc;

  for (let y = 0; y < h; y++) {
    const ym = y > 0 ? y - 1 : 0;
    const yp = y < h - 1 ? y + 1 : h - 1;
    for (let x = 0; x < w; x++) {
      const xm = x > 0 ? x - 1 : 0;
      const xp = x < w - 1 ? x + 1 : w - 1;

      const tl = hf[ym * w + xm];
      const tc = hf[ym * w + x];
      const tr = hf[ym * w + xp];
      const ml = hf[y * w + xm];
      const mr = hf[y * w + xp];
      const bl = hf[yp * w + xm];
      const bc = hf[yp * w + x];
      const br = hf[yp * w + xp];

      const gx = tr + 2 * mr + br - (tl + 2 * ml + bl);
      const gy = bl + 2 * bc + br - (tl + 2 * tc + tr);

      const nx = -gx * K;
      const ny = gy * K;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + 1);

      const idx = y * w + x;
      const p = idx * 4;
      const ao = clamp01(1 - Math.max(mid[idx] - ds[idx], 0) * 6);

      out[p] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      out[p + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      out[p + 2] = Math.round(ao * 255);
      out[p + 3] = Math.round(clamp01(depth[idx]) * 255);
    }
  }

  mCtx.putImageData(mapData, 0, 0);

  const depthSampler = (u: number, v: number) => {
    const x = Math.min(w - 1, Math.max(0, Math.round(u * (w - 1))));
    const y = Math.min(h - 1, Math.max(0, Math.round((1 - v) * (h - 1))));
    return depth[y * w + x] ?? 0.5;
  };

  return { width: w, height: h, photoCanvas, mapCanvas, depthSampler };
}

const cache = new Map<string, Promise<PortraitAssets>>();

export function loadPortraitAssets(src: string, maxHeight = 900): Promise<PortraitAssets> {
  const key = `${src}@${maxHeight}`;
  const existing = cache.get(key);
  if (existing) return existing;

  const promise = new Promise<PortraitAssets>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => resolve(buildPortraitAssets(img, maxHeight));
    img.onerror = () => reject(new Error(`Failed to load portrait image: ${src}`));
    img.src = src;
  });

  cache.set(key, promise);
  return promise;
}
