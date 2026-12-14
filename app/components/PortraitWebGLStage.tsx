"use client";

import Image from "next/image";
import { type MutableRefObject, type RefObject, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { loadPortraitAssets } from "@/app/lib/portraitDepthMap";

export interface PortraitRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface PortraitWebGLStageProps {
  src: string;
  alt: string;
  stageBoxRef: RefObject<HTMLDivElement | null>;
  heroAnchorRef: RefObject<HTMLDivElement | null>;
  aboutAnchorRef: RefObject<HTMLDivElement | null>;
  scrollProgressRef: MutableRefObject<number>;
  hudLabels: readonly [string, string, string];
  reducedMotion: boolean;
}

const PLANE_W = 1;
const PLANE_H = 1.25;
const FOV = 30;
const D0 = 4;
const DISP_FULL = 0.42;
const BG_SRGB = new THREE.Vector3(9 / 255, 9 / 255, 10 / 255);

// Piecewise scroll q -> timeline p matching leandropuca.it (slows during 3-layer split)
const QK = [0, 0.52, 0.8, 1] as const;
const PK = [0, 0.7, 0.74, 1] as const;

// 3 UV anchor points on the 4:5 portrait (eye/glasses, cheek, collar) for split connectors
const ANCHORS: ReadonlyArray<readonly [number, number]> = [
  [0.42, 0.62],
  [0.56, 0.53],
  [0.48, 0.3],
];

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function seg(p: number, a: number, b: number): number {
  return clamp01((p - a) / (b - a));
}

function smooth(a: number, b: number, x: number): number {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function toP(q: number): number {
  for (let i = 1; i < QK.length; i++) {
    if (q <= QK[i]) {
      return PK[i - 1] + ((PK[i] - PK[i - 1]) * (q - QK[i - 1])) / (QK[i] - QK[i - 1]);
    }
  }
  return 1;
}

interface StageState {
  intro: number;
  scanY: number;
  scanVis: number;
  depthMix: number;
  scanRelief: number;
  relief: number;
  ex: number;
  explode: number;
  collapse: number;
  relight: number;
  wire: number;
  rotY: number;
  rotX: number;
  camK: number;
}

function stageState(p: number): StageState {
  const intro = easeInOutCubic(seg(p, 0.0, 0.1));
  const scan = seg(p, 0.2, 0.42);
  const depthIn = easeInOutCubic(seg(p, 0.19, 0.225));
  const depthOut = easeInOutCubic(seg(p, 0.435, 0.53));
  const relief = easeInOutCubic(seg(p, 0.44, 0.57));
  const explode = easeInOutCubic(seg(p, 0.585, 0.68));
  const collapse = easeInOutCubic(seg(p, 0.755, 0.845));
  const relight = easeInOutCubic(seg(p, 0.8, 0.9));
  const ex = explode * (1 - collapse);

  let rotY = lerp(0, 0.34, intro);
  rotY = lerp(rotY, 0.24, easeInOutCubic(scan));
  rotY = lerp(rotY, 0.56, relief);
  rotY = lerp(rotY, 0.58, explode);
  rotY = lerp(rotY, 0.0, collapse);

  let rotX = lerp(0, 0.09, intro);
  rotX = lerp(rotX, 0.13, relief);
  rotX = lerp(rotX, 0.0, collapse);

  let camK = lerp(1, 1.12, intro);
  camK = lerp(camK, 1.78, explode);
  camK = lerp(camK, 1.04, collapse);

  return {
    intro,
    scanY: lerp(1.04, -0.04, scan),
    scanVis: smooth(0.19, 0.215, p) * (1 - smooth(0.415, 0.44, p)),
    depthMix: depthIn * (1 - depthOut),
    scanRelief: 0.035 * depthIn,
    relief,
    ex,
    explode,
    collapse,
    relight,
    wire: smooth(0.47, 0.54, p) * (1 - smooth(0.7, 0.8, p)) * 0.55,
    rotY,
    rotX,
    camK,
  };
}

const RELIGHT_VERT = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uTexel;
  uniform float uDisp;
  uniform float uScanY;
  uniform float uScanRelief;
  uniform float uDetail;

  varying vec2 vUv;
  varying vec3 vLocal;

  float smoothHeight(vec2 uv) {
    return texture2D(uMap, clamp(uv, 0.002, 0.998)).a;
  }

  float broadHeight(vec2 uv) {
    vec2 o = uTexel * 30.0;
    float h = 0.0;
    h += texture2D(uMap, clamp(uv + vec2( o.x, 0.0), 0.002, 0.998)).a;
    h += texture2D(uMap, clamp(uv + vec2(-o.x, 0.0), 0.002, 0.998)).a;
    h += texture2D(uMap, clamp(uv + vec2(0.0,  o.y), 0.002, 0.998)).a;
    h += texture2D(uMap, clamp(uv + vec2(0.0, -o.y), 0.002, 0.998)).a;
    h += texture2D(uMap, clamp(uv + o * 0.7, 0.002, 0.998)).a;
    h += texture2D(uMap, clamp(uv - o * 0.7, 0.002, 0.998)).a;
    h += texture2D(uMap, clamp(uv + vec2(o.x, -o.y) * 0.7, 0.002, 0.998)).a;
    h += texture2D(uMap, clamp(uv + vec2(-o.x, o.y) * 0.7, 0.002, 0.998)).a;
    return h / 8.0;
  }

  void main() {
    vUv = uv;
    float h0 = smoothHeight(uv);
    float h = h0 + uDetail * (h0 - broadHeight(uv)) * smoothstep(0.15, 0.45, h0);
    float scanned = smoothstep(uScanY - 0.015, uScanY + 0.015, uv.y);
    float d = uDisp + uScanRelief * scanned;
    vec3 p = position;
    p.z += (h - 0.35) * d;
    vLocal = p;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const RELIGHT_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uPhoto;
  uniform sampler2D uMap;
  uniform vec2 uSize;

  uniform int uMode;
  uniform vec3 uLightPos;
  uniform vec3 uLightColor;
  uniform float uLightInt;
  uniform float uRadius;
  uniform float uSoft;
  uniform float uAmbient;
  uniform float uSpec;
  uniform float uVH;
  uniform float uShadow;
  uniform vec3 uCamLocal;

  uniform float uScanY;
  uniform float uDepthMix;
  uniform float uBand;
  uniform float uWire;
  uniform float uOpacity;
  uniform vec3 uBg;
  uniform float uMelt;
  uniform float uHeroEdge;
  uniform float uNarrow;

  uniform vec2 uHoverUv;
  uniform vec2 uHoverParallax;
  uniform float uHoverAmt;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vLocal;

  float heightAt(vec2 uv) {
    return (texture2D(uMap, clamp(uv, 0.002, 0.998)).a - 0.35) * uVH;
  }

  vec3 toLinear(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }
  vec3 toGamma(vec3 c)  { return pow(max(c, 0.0), vec3(1.0 / 2.2)); }

  vec3 depthColor(float h) {
    float v = pow(clamp(h, 0.0, 1.0), 0.85);
    return mix(vec3(v), vec3(v) * vec3(1.0, 0.95, 0.88), v * 0.5);
  }

  vec3 shoulder(vec3 c) {
    vec3 over = max(c - 0.78, 0.0);
    return min(c, vec3(0.78)) + over / (1.0 + over * 1.5);
  }

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    // Subtle internal hover warp & micro-parallax strictly inside the stationary frame
    vec2 uv = vUv - uHoverParallax * uHoverAmt;
    if (uHoverAmt > 0.001) {
      vec2 diff = uv - uHoverUv;
      float d = length(diff);
      float falloff = exp(-d * 4.2);
      float wave = sin(d * 20.0 - uTime * 2.4) * 0.0018 * falloff * uHoverAmt;
      uv += normalize(diff + vec2(1e-4)) * wave;
    }
    uv = clamp(uv, 0.001, 0.999);

    vec3 photo = texture2D(uPhoto, uv).rgb;
    float lum = dot(photo, vec3(0.2126, 0.7152, 0.0722));
    vec4 nTex = texture2D(uMap, uv);
    float ao = mix(1.0, nTex.b, 0.55);
    float h = nTex.a;

    vec3 col;

    if (uMode == 1) {
      col = depthColor(h);
    } else if (uMode == 2) {
      col = photo;
    } else {
      vec2 nxy = nTex.rg * 2.0 - 1.0;
      vec3 n = normalize(vec3(nxy, sqrt(max(0.04, 1.0 - dot(nxy, nxy)))));
      vec3 pos = vec3(vLocal.xy, heightAt(uv));

      vec3 L = uLightPos - pos;
      float dist = length(L);
      vec3 l = L / max(dist, 1e-4);
      float wrap = 0.3 + uSoft * 0.5;
      float ndl = clamp((dot(n, l) + wrap) / (1.0 + wrap), 0.0, 1.0);
      ndl = mix(ndl, ndl * ndl * (3.0 - 2.0 * ndl), 0.35);

      float r = max(uRadius, 0.05);
      float att = exp(-(dist * dist) / (r * r) * mix(2.6, 1.25, uSoft));

      float shadow = 1.0;
      if (uShadow > 0.001) {
        float occ = 0.0;
        float reach = min(1.0, 0.24 / max(length(L.xy), 1e-3));
        float j = hash(uv * 731.0) * 0.8;
        for (int i = 1; i <= 14; i++) {
          float f = (float(i) + j) / 14.0 * reach;
          vec3 s = pos + L * f;
          vec2 suv = s.xy / uSize + 0.5;
          float sh = heightAt(suv);
          occ = max(occ, smoothstep(0.0, 0.005 + uSoft * 0.016, sh - s.z) * (1.0 - f * 0.6));
        }
        shadow = 1.0 - occ * uShadow;
      }

      vec3 v = normalize(uCamLocal - pos);
      vec3 hv = normalize(l + v);
      float gloss = mix(64.0, 16.0, uSoft);
      float specMask = smoothstep(0.22, 0.78, lum);
      float spec = pow(max(dot(n, hv), 0.0), gloss) * uSpec * specMask * (gloss + 8.0) / 80.0;

      vec3 lin = toLinear(photo);
      vec3 albedo = lin * 0.84 + 0.04 * smoothstep(0.03, 0.35, lum);
      vec3 base = lin * uAmbient * mix(1.0, ao, 0.35);
      vec3 added = (albedo * ndl * 1.15 + spec) * att * shadow * ao * uLightInt * uLightColor;

      // Subtle soft-light cursor sheen localized near pointer
      if (uHoverAmt > 0.001) {
        float sheenD = length(uv - uHoverUv);
        float sheen = exp(-sheenD * sheenD * 9.0) * 0.1 * uHoverAmt;
        added += vec3(1.0, 0.96, 0.9) * sheen * (0.35 + lum * 0.65);
      }

      col = toGamma(shoulder(base + added));

      // Scan & depth-sample reveal
      float scanned = smoothstep(uScanY - 0.0035, uScanY + 0.0035, vUv.y);
      col = mix(col, depthColor(h), uDepthMix * scanned);

      float bandD = abs(vUv.y - uScanY);
      float band = exp(-bandD * 420.0) * 0.9 + exp(-bandD * 60.0) * 0.18;
      col += vec3(1.0, 0.94, 0.84) * band * uBand;

      // Trailing sample markers
      vec2 g = vUv * vec2(36.0, 45.0);
      vec2 gf = abs(fract(g) - 0.5);
      float dotM = smoothstep(0.09, 0.0, max(gf.x, gf.y)) * step(0.62, hash(floor(g)));
      float trail = scanned * exp(-(vUv.y - uScanY) * 14.0);
      col += vec3(1.0, 0.9, 0.75) * dotM * trail * uBand * 0.55;

      // Anti-aliased 48x60 wireframe grid during relief/split
      if (uWire > 0.001) {
        vec2 q = vUv * vec2(48.0, 60.0);
        vec2 w = abs(fract(q - 0.5) - 0.5) / fwidth(q);
        float line = 1.0 - min(min(w.x, w.y), 1.0);
        col = mix(col, vec3(0.92, 0.9, 0.86), line * uWire * 0.52);
      }

      // Melt dark studio background and outer edges seamlessly into #09090A (exact sRGB match)
      if (uMelt > 0.001) {
        float edge = smoothstep(0.0, 0.08, vUv.x)
          * smoothstep(1.0, 0.92, vUv.x)
          * smoothstep(0.0, 0.06, vUv.y)
          * smoothstep(1.0, 0.94, vUv.y);
        float bgm = (1.0 - smoothstep(0.035, 0.12, lum)) * (1.0 - smoothstep(0.24, 0.44, h));
        col = mix(col, uBg, uMelt * (1.0 - edge * (1.0 - bgm)));
      }
    }

    // Seamless Hero edge melt matching leandropuca.it (16% left, 16% bottom on desktop)
    float heroDesktop = smoothstep(0.0, 0.16, vUv.x) * smoothstep(0.0, 0.16, vUv.y);
    float heroMobile = smoothstep(0.0, 0.1, vUv.y);
    float heroMask = mix(1.0, mix(heroDesktop, heroMobile, uNarrow), uHeroEdge);

    // Subtle outer border alpha feather when melted in Hero/About so zero box edge appears
    float meltAlpha = mix(1.0, smoothstep(0.0, 0.04, vUv.x) * smoothstep(1.0, 0.96, vUv.x) * smoothstep(0.0, 0.04, vUv.y) * smoothstep(1.0, 0.96, vUv.y), uMelt);

    gl_FragColor = vec4(col, uOpacity * heroMask * meltAlpha);
  }
`;

const SCAN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SCAN_FRAG = /* glsl */ `
  precision highp float;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float edgeX = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
    float d = vUv.y - 0.35;
    float core = exp(-abs(d) * 30.0) * 0.9 + exp(-abs(d) * 5.0) * 0.25;
    float a = edgeX * core * uOpacity;
    gl_FragColor = vec4(vec3(1.0, 0.95, 0.86) * a, a);
  }
`;

const GLOW_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec2 scale = vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
    mv.xy += position.xy * scale;
    gl_Position = projectionMatrix * mv;
  }
`;

const GLOW_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float core = smoothstep(0.16, 0.0, d);
    float halo = exp(-d * 5.5) * 0.55;
    float a = (core + halo) * uOpacity * smoothstep(1.0, 0.7, d);
    gl_FragColor = vec4(mix(uColor, vec3(1.0), core) * a, a);
  }
`;

function createCornerTicks(): THREE.LineSegments {
  const w = PLANE_W / 2 + 0.03;
  const h = PLANE_H / 2 + 0.03;
  const k = 0.06;
  const pts: number[] = [];
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const y = sy * h;
      pts.push(sx * w, y, 0, sx * (w - k), y, 0);
      pts.push(sx * w, y, 0, sx * w, y - sy * k, 0);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  const mat = new THREE.LineBasicMaterial({
    color: 0xe8e2d8,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const lines = new THREE.LineSegments(geo, mat);
  lines.renderOrder = 3;
  return lines;
}

/**
 * Single-element Three.js WebGL stage matching leandropuca.it:
 * - Reads exact empty Hero and About layout anchor bounds (zero duplicate ghost images)
 * - Stationary Hero frame with natural facial clarity and depth-aware pointer relight/sheen
 * - Smooth cubic morph -> 3D perpendicular scan sheet -> 3-layer split with connectors -> orbiting relight
 */
export function PortraitWebGLStage({
  src,
  alt,
  stageBoxRef,
  heroAnchorRef,
  aboutAnchorRef,
  scrollProgressRef,
  hudLabels,
  reducedMotion,
}: PortraitWebGLStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labMeshRef = useRef<HTMLSpanElement>(null);
  const labDepthRef = useRef<HTMLSpanElement>(null);
  const labRgbRef = useRef<HTMLSpanElement>(null);
  const labScanRef = useRef<HTMLSpanElement>(null);
  const labLightRef = useRef<HTMLSpanElement>(null);

  const [stageReady, setStageReady] = useState(false);
  const [fallbackRect, setFallbackRect] = useState<PortraitRect>({
    left: 800,
    top: 0,
    width: 560,
    height: 700,
  });

  useEffect(() => {
    const stageBox = stageBoxRef.current;
    const heroEl = heroAnchorRef.current;
    const aboutEl = aboutAnchorRef.current;
    const canvas = canvasRef.current;
    if (!stageBox || !heroEl || !aboutEl || !canvas) return;

    const metrics = {
      stageW: 1440,
      stageH: 700,
      hero: { left: 800, top: 0, width: 560, height: 700 },
      about: { left: 540, top: 120, width: 360, height: 450 },
    };

    const measureAnchors = () => {
      const sr = stageBox.getBoundingClientRect();
      const hr = heroEl.getBoundingClientRect();
      const ar = aboutEl.getBoundingClientRect();

      metrics.stageW = Math.max(1, sr.width);
      metrics.stageH = Math.max(1, sr.height);
      metrics.hero = {
        left: hr.left - sr.left,
        top: hr.top - sr.top,
        width: Math.max(1, hr.width),
        height: Math.max(1, hr.height),
      };
      metrics.about = {
        left: ar.left - sr.left,
        top: ar.top - sr.top,
        width: Math.max(1, ar.width),
        height: Math.max(1, ar.height),
      };

      setFallbackRect(metrics.hero);
    };

    measureAnchors();

    if (reducedMotion) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        stencil: false,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setClearColor(0x000000, 0);
    const mobileViewport = window.innerWidth <= 820;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobileViewport ? 1.25 : 1.5));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 50);
    camera.position.set(0, 0, D0);

    const group = new THREE.Group();
    scene.add(group);

    const syncRendererSize = () => {
      measureAnchors();
      renderer.setSize(metrics.stageW, metrics.stageH, false);
      camera.aspect = metrics.stageW / metrics.stageH;
      camera.updateProjectionMatrix();
    };
    syncRendererSize();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncRendererSize) : null;
    ro?.observe(stageBox);
    ro?.observe(heroEl);
    ro?.observe(aboutEl);
    window.addEventListener("resize", syncRendererSize, { passive: true });
    document.fonts?.ready.then(syncRendererSize);

    let disposed = false;
    let rafId = 0;
    let isStageVisible = true;
    let wakeStage = () => {};
    let cleanupAssets = () => {};

    const ioStage =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const vis = entries[0]?.isIntersecting ?? true;
              if (vis && !isStageVisible) {
                isStageVisible = true;
                wakeStage();
              } else if (!vis) {
                isStageVisible = false;
                cancelAnimationFrame(rafId);
                rafId = 0;
              }
            },
            { rootMargin: "120px 0px" }
          )
        : null;
    ioStage?.observe(stageBox);

    const onVisibilityChange = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (isStageVisible) {
        wakeStage();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    loadPortraitAssets(src, 900)
      .then((assets) => {
        if (disposed) return;

        const maxAniso = renderer.capabilities.getMaxAnisotropy();
        const wrapTexture = (source: HTMLCanvasElement, mips: boolean) => {
          const tex = new THREE.Texture(source);
          tex.colorSpace = THREE.NoColorSpace;
          tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.generateMipmaps = mips;
          tex.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.anisotropy = Math.min(8, maxAniso);
          tex.needsUpdate = true;
          return tex;
        };

        const photoTex = wrapTexture(assets.photoCanvas, true);
        const mapTex = wrapTexture(assets.mapCanvas, false);
        const texel = new THREE.Vector2(1 / assets.width, 1 / assets.height);

        const segX = mobileViewport ? 110 : 200;
        const segY = Math.round(segX * 1.25);
        const geometry = new THREE.PlaneGeometry(PLANE_W, PLANE_H, segX, segY);

        const makeMat = (mode: 0 | 1 | 2) =>
          new THREE.ShaderMaterial({
            vertexShader: RELIGHT_VERT,
            fragmentShader: RELIGHT_FRAG,
            transparent: true,
            depthWrite: mode === 0,
            uniforms: {
              uPhoto: { value: photoTex },
              uMap: { value: mapTex },
              uTexel: { value: texel },
              uSize: { value: new THREE.Vector2(PLANE_W, PLANE_H) },
              uDisp: { value: 0 },
              uScanY: { value: 1.04 },
              uScanRelief: { value: 0 },
              uDetail: { value: 1.6 },
              uMode: { value: mode },
              uLightPos: { value: new THREE.Vector3(-0.18, 0.22, 0.24) },
              uLightColor: { value: new THREE.Color(1, 0.95, 0.88) },
              uLightInt: { value: 0.65 },
              uRadius: { value: 0.44 },
              uSoft: { value: 0.34 },
              uAmbient: { value: 0.62 },
              uSpec: { value: 0.42 },
              uVH: { value: 0.18 },
              uShadow: { value: 0.45 },
              uCamLocal: { value: new THREE.Vector3(0, 0, D0) },
              uDepthMix: { value: 0 },
              uBand: { value: 0 },
              uWire: { value: 0 },
              uOpacity: { value: mode === 0 ? 1 : 0 },
              uBg: { value: BG_SRGB.clone() },
              uMelt: { value: 1 },
              uHeroEdge: { value: 1 },
              uNarrow: { value: 0 },
              uHoverUv: { value: new THREE.Vector2(0.5, 0.5) },
              uHoverParallax: { value: new THREE.Vector2(0, 0) },
              uHoverAmt: { value: 0 },
              uTime: { value: 0 },
            },
          });

        const matMesh = makeMat(0);
        const matDepth = makeMat(1);
        const matRgb = makeMat(2);

        const mesh = new THREE.Mesh(geometry, matMesh);
        const depthLayer = new THREE.Mesh(geometry, matDepth);
        const rgbLayer = new THREE.Mesh(geometry, matRgb);
        mesh.renderOrder = 2;
        depthLayer.renderOrder = 1;
        rgbLayer.renderOrder = 0;

        const tickMesh = createCornerTicks();
        const tickDepth = createCornerTicks();
        const tickRgb = createCornerTicks();
        mesh.add(tickMesh);
        depthLayer.add(tickDepth);
        rgbLayer.add(tickRgb);

        group.add(rgbLayer);
        group.add(depthLayer);
        group.add(mesh);

        // Perpendicular 3D scan sheet cutting across the face
        const scanMat = new THREE.ShaderMaterial({
          uniforms: { uOpacity: { value: 0 } },
          vertexShader: SCAN_VERT,
          fragmentShader: SCAN_FRAG,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        });
        const scanGeo = new THREE.PlaneGeometry(PLANE_W * 1.16, 0.5);
        const scanSheet = new THREE.Mesh(scanGeo, scanMat);
        scanSheet.rotation.x = Math.PI / 2;
        scanSheet.renderOrder = 4;
        mesh.add(scanSheet);

        // Orbiting light orb for Relight stage
        const glowMat = new THREE.ShaderMaterial({
          uniforms: {
            uColor: { value: new THREE.Color(1, 0.93, 0.82) },
            uOpacity: { value: 0 },
          },
          vertexShader: GLOW_VERT,
          fragmentShader: GLOW_FRAG,
          transparent: true,
          depthWrite: false,
          depthTest: false,
          blending: THREE.AdditiveBlending,
        });
        const glowGeo = new THREE.PlaneGeometry(1, 1);
        const glow = new THREE.Mesh(glowGeo, glowMat);
        glow.scale.setScalar(0.09);
        glow.renderOrder = 6;
        group.add(glow);

        // 3D connectors between the split layers
        const connPositions = new Float32Array(ANCHORS.length * 2 * 2 * 3);
        const connGeo = new THREE.BufferGeometry();
        connGeo.setAttribute("position", new THREE.BufferAttribute(connPositions, 3));
        const connMat = new THREE.LineBasicMaterial({
          color: 0xf2e6d2,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        });
        const connectors = new THREE.LineSegments(connGeo, connMat);
        connectors.renderOrder = 5;
        connectors.frustumCulled = false;
        group.add(connectors);

        const raycaster = new THREE.Raycaster();
        const ndc = new THREE.Vector2();
        const hitPlane = new THREE.Plane();
        const tmpVec = new THREE.Vector3();
        const meshNorm = new THREE.Vector3();
        const meshOrigin = new THREE.Vector3();

        const pointerToLight = (px: number, py: number, height: number) => {
          ndc.set((px / metrics.stageW) * 2 - 1, -(py / metrics.stageH) * 2 + 1);
          raycaster.setFromCamera(ndc, camera);
          mesh.updateMatrixWorld();
          meshNorm.set(0, 0, 1).transformDirection(mesh.matrixWorld);
          meshOrigin.setFromMatrixPosition(mesh.matrixWorld);
          hitPlane.setFromNormalAndCoplanarPoint(meshNorm, meshOrigin);
          const hit = raycaster.ray.intersectPlane(hitPlane, tmpVec);
          if (!hit) return null;
          const local = mesh.worldToLocal(hit.clone());
          local.z = height;
          return local;
        };

        const project = (obj: THREE.Object3D, lx: number, ly: number, lz = 0) => {
          tmpVec.set(lx, ly, lz);
          obj.localToWorld(tmpVec);
          tmpVec.project(camera);
          return {
            x: (tmpVec.x * 0.5 + 0.5) * metrics.stageW,
            y: (-tmpVec.y * 0.5 + 0.5) * metrics.stageH,
          };
        };

        const placeLabel = (
          el: HTMLSpanElement | null,
          pt: { x: number; y: number },
          opacity: number,
          dx = 0,
          dy = 0
        ) => {
          if (!el) return;
          el.style.opacity = opacity.toFixed(3);
          if (opacity < 0.002) return;
          el.style.transform = `translate3d(${(pt.x + dx).toFixed(1)}px, ${(pt.y + dy).toFixed(1)}px, 0)`;
        };

        const stepAbove = (
          pt: { x: number; y: number },
          el: HTMLSpanElement | null,
          next: { x: number; y: number },
          nextY: number
        ) => {
          const y = pt.y - 28;
          const w = el?.offsetWidth || 120;
          return next.x - pt.x < w + 8 && Math.abs(y - nextY) < 22 ? Math.min(y, nextY - 22) : y;
        };

        const ptr = {
          x: metrics.hero.left + metrics.hero.width * 0.5,
          y: metrics.hero.top + metrics.hero.height * 0.4,
          inside: false,
          u: 0.5,
          v: 0.5,
          nx: 0,
          ny: 0,
        };
        const ptrSmooth = { u: 0.5, v: 0.5, nx: 0, ny: 0, hover: 0 };
        const heroLight = new THREE.Vector3(-0.18, 0.22, 0.24);
        const restLight = new THREE.Vector3(-0.18, 0.22, 0.24);
        const keyLight = new THREE.Vector3();
        const movingLight = new THREE.Vector3();
        const activeLight = new THREE.Vector3();
        const camLocalPos = new THREE.Vector3();
        let lastScanText = "";
        let lastLightText = "";

        const onPointerMove = (e: PointerEvent) => {
          if (e.pointerType === "touch") return;
          const sr = stageBox.getBoundingClientRect();
          const sx = e.clientX - sr.left;
          const sy = e.clientY - sr.top;
          const hr = metrics.hero;
          const lx = (sx - hr.left) / hr.width;
          const ly = (sy - hr.top) / hr.height;
          const insideHero = lx >= 0 && lx <= 1 && ly >= 0 && ly <= 1;

          ptr.x = sx;
          ptr.y = sy;
          ptr.inside = insideHero;
          if (insideHero) {
            ptr.u = clamp01(lx);
            ptr.v = clamp01(1 - ly);
            ptr.nx = lx - 0.5;
            ptr.ny = ly - 0.5;
          } else {
            ptr.nx = 0;
            ptr.ny = 0;
          }
        };

        const onPointerLeave = () => {
          ptr.inside = false;
          ptr.nx = 0;
          ptr.ny = 0;
        };

        window.addEventListener("pointermove", onPointerMove, { passive: true });
        document.documentElement.addEventListener("mouseleave", onPointerLeave);

        renderer.compile(scene, camera);

        let smoothP = toP(scrollProgressRef.current);
        let elapsed = 0;
        let lastTime = performance.now();
        let firstPainted = false;

        const mx = -1; // Mirrored split orientation matching leandropuca.it

        const tick = (now: number) => {
          if (disposed) return;
          const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
          lastTime = now;
          elapsed += dt;

          const q = clamp01(scrollProgressRef.current);
          const targetP = toP(q);
          smoothP += (targetP - smoothP) * (1 - Math.pow(0.0009, dt));
          if (Math.abs(targetP - smoothP) < 1e-5) smoothP = targetP;
          const p = smoothP;

          const s = stageState(p);
          const { stageW: W, stageH: Ht, hero: r, about: ar } = metrics;
          const Hv = 2 * D0 * Math.tan(((FOV * Math.PI) / 180) / 2);
          const Wv = Hv * (W / Ht);
          const narrow = W / Ht < 0.9;

          // Hero & About placement measured directly from empty layout anchor refs
          const sHero = ((r.height / Ht) * Hv) / PLANE_H;
          const hx = ((r.left + r.width / 2) / W - 0.5) * Wv;
          const hy = -((r.top + r.height / 2) / Ht - 0.5) * Hv;

          let sTech = ((ar.height / Ht) * Hv) / PLANE_H;
          if (narrow) sTech = Math.min(sTech, (0.78 * Wv) / PLANE_W);
          const tx = narrow ? 0 : ((ar.left + ar.width / 2) / W - 0.5) * Wv;
          const ty = -((ar.top + ar.height / 2) / Ht - 0.5) * Hv;

          group.position.set(lerp(hx, tx, s.intro), lerp(hy, ty, s.intro), 0);
          group.scale.setScalar(lerp(sHero, sTech, s.intro));
          group.rotation.set(s.rotX, s.rotY * mx, 0);
          camera.position.set(0, 0, D0 * s.camK * (narrow ? 1 + 0.55 * s.ex : 1));
          camera.lookAt(0, 0, 0);

          // 3-Layer Split positions
          const ex = s.ex;
          mesh.position.set(0.3 * ex * mx, 0, 0.4 * ex);
          depthLayer.position.set(0, 0, -0.26 * ex);
          rgbLayer.position.set(-0.3 * ex * mx, 0, -0.92 * ex);

          const layerOpacity = smooth(0.0, 0.4, ex);
          matDepth.uniforms.uOpacity.value = layerOpacity * 0.94;
          matRgb.uniforms.uOpacity.value = layerOpacity * 0.94;
          depthLayer.visible = rgbLayer.visible = layerOpacity > 0.002;

          // Corner ticks
          const tickBase = smooth(0.05, 0.1, s.intro) * (1 - smooth(0.0, 0.15, s.relight));
          (tickMesh.material as THREE.LineBasicMaterial).opacity = Math.max(
            tickBase * 0.55,
            layerOpacity * 0.5
          );
          (tickDepth.material as THREE.LineBasicMaterial).opacity = layerOpacity * 0.5;
          (tickRgb.material as THREE.LineBasicMaterial).opacity = layerOpacity * 0.5;

          // Damped pointer light & subtle internal hover parallax/sheen
          const lk = 1 - Math.pow(0.002, dt);
          const hoverActive = p < 0.04 && ptr.inside ? 1 : 0;
          ptrSmooth.hover += (hoverActive - ptrSmooth.hover) * lk;
          ptrSmooth.u += (ptr.u - ptrSmooth.u) * lk;
          ptrSmooth.v += (ptr.v - ptrSmooth.v) * lk;
          ptrSmooth.nx += (ptr.nx - ptrSmooth.nx) * lk;
          ptrSmooth.ny += (ptr.ny - ptrSmooth.ny) * lk;

          if (s.intro < 1) {
            if (hoverActive) {
              const tg = pointerToLight(ptr.x, ptr.y, 0.24);
              if (tg) heroLight.lerp(tg, lk);
            } else {
              heroLight.lerp(restLight, lk);
            }
          }

          // Lighting trajectory: Hero pointer -> raking key during split -> orbiting relight
          keyLight.set(-0.62 * mx, 0.34, 0.42);
          const a = elapsed * 0.55 + s.relight * 2.4;
          movingLight.set(
            0.3 * Math.cos(a) * mx,
            0.07 + 0.27 * Math.sin(a * 0.8),
            0.22 + 0.04 * Math.sin(a * 1.3)
          );
          if (s.intro < 0.999) {
            activeLight.copy(heroLight);
          } else {
            activeLight.copy(keyLight).lerp(movingLight, s.relight);
          }

          const u = matMesh.uniforms;
          const disp = DISP_FULL * s.relief;
          u.uDisp.value = disp;
          u.uScanRelief.value = s.scanRelief;
          u.uScanY.value = s.scanY;
          u.uDepthMix.value = s.depthMix;
          u.uBand.value = s.scanVis;
          u.uWire.value = s.wire;
          u.uMelt.value = Math.max(1 - s.intro, s.collapse);
          u.uHeroEdge.value = 1 - s.intro;
          u.uNarrow.value = narrow ? 1 : 0;

          u.uHoverUv.value.set(ptrSmooth.u, ptrSmooth.v);
          u.uHoverParallax.value.set(ptrSmooth.nx * 0.0045, -ptrSmooth.ny * 0.0045);
          u.uHoverAmt.value = ptrSmooth.hover * (1 - s.intro);
          u.uTime.value = elapsed;

          u.uLightPos.value.copy(activeLight);

          // Keep facial exposure clear in Hero with expressive cursor relighting
          const heroInt = (0.65 + 0.5 * ptrSmooth.hover) * (1 - s.intro);
          const keyInt = 0.82 * s.relief * (1 - s.relight);
          u.uLightInt.value = heroInt + keyInt + 1.2 * s.relight;

          let amb = lerp(0.62, 0.95, s.intro);
          amb = lerp(amb, 0.68, s.relief);
          amb = lerp(amb, 0.72, s.relight);
          u.uAmbient.value = amb;
          u.uRadius.value = lerp(lerp(0.44, 1.4, s.intro), 0.46, s.relight);
          u.uSoft.value = lerp(lerp(0.34, 0.8, s.intro), 0.38, s.relight);
          u.uShadow.value = lerp(0.42, 0.5, s.relief);

          group.updateMatrixWorld(true);
          camLocalPos.copy(camera.position);
          u.uCamLocal.value.copy(mesh.worldToLocal(camLocalPos));

          // Scan sheet plane
          scanSheet.position.set(0, (s.scanY - 0.5) * PLANE_H, 0.075);
          scanMat.uniforms.uOpacity.value = s.scanVis * 0.5;
          scanSheet.visible = s.scanVis > 0.002;

          // Relight orb
          glow.position.copy(activeLight).add(mesh.position);
          const glowOp = s.relight * (1 - smooth(0.93, 0.98, p));
          glowMat.uniforms.uOpacity.value = glowOp;
          glow.visible = glowOp > 0.002;

          // 3-layer connectors
          const connOp = smooth(0.35, 0.85, ex) * 0.5;
          connMat.opacity = connOp;
          connectors.visible = connOp > 0.002;
          if (connectors.visible) {
            const attr = connGeo.getAttribute("position") as THREE.BufferAttribute;
            const posArr = attr.array as Float32Array;
            let idx = 0;
            const totalDisp = disp + s.scanRelief;
            for (const [uu, vv] of ANCHORS) {
              const ax = (uu - 0.5) * PLANE_W;
              const ay = (vv - 0.5) * PLANE_H;
              const hz = (assets.depthSampler(uu, vv) - 0.35) * totalDisp;
              posArr[idx++] = ax + rgbLayer.position.x;
              posArr[idx++] = ay;
              posArr[idx++] = rgbLayer.position.z;
              posArr[idx++] = ax + depthLayer.position.x;
              posArr[idx++] = ay;
              posArr[idx++] = depthLayer.position.z;
              posArr[idx++] = ax + depthLayer.position.x;
              posArr[idx++] = ay;
              posArr[idx++] = depthLayer.position.z;
              posArr[idx++] = ax + mesh.position.x;
              posArr[idx++] = ay;
              posArr[idx++] = mesh.position.z + hz;
            }
            attr.needsUpdate = true;
          }

          renderer.render(scene, camera);

          if (!firstPainted) {
            firstPainted = true;
            setStageReady(true);
          }

          // Projected 10px IBM Plex Mono HUD labels
          const labelOp = smooth(0.45, 0.9, ex);
          const topLocal = PLANE_H / 2 + 0.07;
          const leftLocal = -PLANE_W / 2;
          const pM = project(mesh, leftLocal, topLocal);
          const pD = project(depthLayer, leftLocal, topLocal);
          const pR = project(rgbLayer, leftLocal, topLocal);
          const yR = pR.y - 28;
          const yD = stepAbove(pD, labDepthRef.current, pR, yR);
          const yM = stepAbove(pM, labMeshRef.current, pD, yD);

          placeLabel(labRgbRef.current, pR, labelOp, 0, yR - pR.y);
          placeLabel(labDepthRef.current, pD, labelOp, 0, yD - pD.y);
          placeLabel(labMeshRef.current, pM, labelOp, 0, yM - pM.y);

          const scanLocalY = (s.scanY - 0.5) * PLANE_H;
          const pScan = project(mesh, PLANE_W / 2 + 0.08, scanLocalY, 0.02);
          const scanLabelOp = q >= 0.1 ? s.scanVis : 0;
          if (labScanRef.current) {
            if (scanLabelOp > 0.002) {
              const pct = Math.round((1 - clamp01(s.scanY)) * 100)
                .toString()
                .padStart(3, "0");
              const nextScanText = `Scan ${pct}% · depth sampled`;
              if (nextScanText !== lastScanText) {
                lastScanText = nextScanText;
                labScanRef.current.textContent = nextScanText;
              }
            }
            placeLabel(labScanRef.current, pScan, narrow ? 0 : scanLabelOp, 0, -8);
          }

          const lightOp = s.relight * (1 - smooth(0.93, 0.98, p)) * 0.9;
          const pLight = project(group, glow.position.x, glow.position.y, glow.position.z);
          if (labLightRef.current) {
            if (lightOp > 0.002) {
              const fmt = (v: number) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(2);
              const nextLightText = `Light ${fmt(activeLight.x)} ${fmt(activeLight.y)} z ${activeLight.z.toFixed(2)}`;
              if (nextLightText !== lastLightText) {
                lastLightText = nextLightText;
                labLightRef.current.textContent = nextLightText;
              }
            }
            placeLabel(labLightRef.current, pLight, lightOp, 12, -6);
          }

          if (isStageVisible && !document.hidden) {
            rafId = requestAnimationFrame(tick);
          } else {
            rafId = 0;
          }
        };

        wakeStage = () => {
          if (disposed || rafId) return;
          lastTime = performance.now();
          rafId = requestAnimationFrame(tick);
        };
        wakeStage();

        cleanupAssets = () => {
          window.removeEventListener("pointermove", onPointerMove);
          document.documentElement.removeEventListener("mouseleave", onPointerLeave);
          geometry.dispose();
          scanGeo.dispose();
          glowGeo.dispose();
          connGeo.dispose();
          matMesh.dispose();
          matDepth.dispose();
          matRgb.dispose();
          scanMat.dispose();
          glowMat.dispose();
          connMat.dispose();
          (tickMesh.material as THREE.Material).dispose();
          (tickDepth.material as THREE.Material).dispose();
          (tickRgb.material as THREE.Material).dispose();
          tickMesh.geometry.dispose();
          tickDepth.geometry.dispose();
          tickRgb.geometry.dispose();
          photoTex.dispose();
          mapTex.dispose();
        };
      })
      .catch(() => {
        // Fallback image stays visible when WebGL assets fail
      });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ioStage?.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      ro?.disconnect();
      window.removeEventListener("resize", syncRendererSize);
      cleanupAssets();
      renderer.dispose();
    };
  }, [aboutAnchorRef, heroAnchorRef, reducedMotion, scrollProgressRef, src, stageBoxRef]);

  return (
    <>
      {/* Pre-WebGL or reduced-motion single static image aligned to the Hero anchor (unmounted once WebGL paints) */}
      {!stageReady && (
        <div
          data-testid="portrait-fallback-frame"
          style={{
            transform: `translate3d(${fallbackRect.left}px, ${fallbackRect.top}px, 0)`,
            width: fallbackRect.width,
            height: fallbackRect.height,
            maskImage:
              "linear-gradient(to right, transparent, #000 14%), linear-gradient(to top, transparent, #000 8%)",
            WebkitMaskImage:
              "linear-gradient(to right, transparent, #000 14%), linear-gradient(to top, transparent, #000 8%)",
            maskComposite: "intersect",
            WebkitMaskComposite: "source-in",
          }}
          className="pointer-events-none absolute top-0 left-0 z-0 overflow-hidden"
        >
          <Image
            src={src}
            alt={alt}
            fill
            preload
            fetchPriority="high"
            quality={95}
            sizes="(max-width: 768px) 80vw, 45vw"
            className="object-cover object-top"
          />
        </div>
      )}

      {/* Single full-stage Three.js WebGL canvas matching .rl-stage on leandropuca.it */}
      <canvas
        ref={canvasRef}
        data-testid="portrait-webgl-stage"
        aria-label={alt}
        role="img"
        style={{ opacity: stageReady ? 1 : 0 }}
        className="pointer-events-none absolute inset-0 z-0 block h-full w-full"
      />

      {/* Unscaled 10px IBM Plex Mono 3D-projected stage HUD labels */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2]">
        <span
          ref={labMeshRef}
          className="absolute top-0 left-0 border-l border-[#ECE8E1]/20 pl-2.5 font-mono text-[10px] leading-[16.5px] tracking-[0.04em] uppercase whitespace-nowrap text-[#ECE8E1] opacity-0 will-change-transform"
        >
          {hudLabels[0]}
        </span>
        <span
          ref={labDepthRef}
          className="absolute top-0 left-0 border-l border-[#ECE8E1]/20 pl-2.5 font-mono text-[10px] leading-[16.5px] tracking-[0.04em] uppercase whitespace-nowrap text-[#ECE8E1] opacity-0 will-change-transform"
        >
          {hudLabels[1]}
        </span>
        <span
          ref={labRgbRef}
          className="absolute top-0 left-0 border-l border-[#ECE8E1]/20 pl-2.5 font-mono text-[10px] leading-[16.5px] tracking-[0.04em] uppercase whitespace-nowrap text-[#ECE8E1] opacity-0 will-change-transform"
        >
          {hudLabels[2]}
        </span>
        <span
          ref={labScanRef}
          data-testid="stage-scan-label"
          className="hidden md:block absolute top-0 left-0 border-l border-[#FFF1DE]/50 pl-2.5 font-mono text-[10px] leading-[16.5px] tracking-[0.04em] uppercase whitespace-nowrap text-[#FFF1DE] opacity-0 will-change-transform"
        >
          Scan 000% · depth sampled
        </span>
        <span
          ref={labLightRef}
          data-testid="stage-light-label"
          className="absolute top-0 left-0 pl-3.5 font-mono text-[10px] leading-[16.5px] tracking-[0.04em] uppercase whitespace-nowrap text-[#FFF1DE] opacity-0 will-change-transform"
        >
          Light +0.00 +0.00 z 0.00
        </span>
      </div>
    </>
  );
}
