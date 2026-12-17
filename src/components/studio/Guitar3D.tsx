"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type * as T from "three";
import { fingeringFor, type Fingering } from "@/lib/studio/fingering";
import type { ChordCode } from "@/lib/studio/theory";

/**
 * A 3D acoustic guitar (three.js, built from code, no model files) lying across the screen at a slight
 * incline, low E string nearest the viewer. Green numbered dots show where each finger goes for the current
 * chord; ○ and × at the nut show open and skipped strings. Rendered only when something changes.
 * Units are centimetres; x runs from the nut (0) to the saddle (scale length), y from low E (−) to high E (+).
 */

export interface Guitar3DProps {
  chord: ChordCode;
  /** Ghost dots for the coming chord, shown when `showNext` is true. */
  next: ChordCode;
  showNext: boolean;
  capo: number;
  /** Zoom in on the fingers instead of showing the whole guitar. Narrow screens always zoom in. */
  close: boolean;
  playing: boolean;
  /**
   * The song's beats, in song seconds. While the song plays, the fingers press and the strings are
   * strummed in time: a full down-strum on each beat and a lighter up-strum halfway to the next.
   */
  beats: readonly number[];
  /** Where the song is now, in song seconds. Read every frame while playing, so strums land on the beat. */
  songTime: () => number;
  label: string;
  /** Shown if WebGL isn't available. */
  fallback: ReactNode;
  className?: string;
}

const SCALE = 64.8;
const FRETS = 20;
const fretX = (n: number) => SCALE * (1 - 2 ** (-n / 12));
const FB_END = fretX(FRETS) + 0.6;
const fbWidth = (x: number) => 4.4 + (1.3 * x) / fretX(FRETS);
const span = (x: number) => 3.55 + (1.75 * x) / SCALE;
const stringY = (i: number, x: number) => -span(x) / 2 + (i * span(x)) / 5;
const stringZ = (x: number) => 1.45 + (0.3 * x) / SCALE;
const FB_TOP = 1.15;
const MARK = 0.82;
const ACCENT = "#39ff88";
const INK = "#0b0d0c";
/** Where a finger goes between two frets: just behind the higher fret, like a real hand. */
const dotX = (fret: number) => fretX(fret - 1) + 0.62 * (fretX(fret) - fretX(fret - 1));
const GAUGES = [0.07, 0.058, 0.047, 0.036, 0.022, 0.017];

interface Api {
  update(p: Guitar3DProps): void;
  dispose(): void;
}

export function Guitar3D(props: Guitar3DProps) {
  const box = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const latest = useRef(props);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    latest.current = props;
    api.current?.update(props);
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [THREE, { RoomEnvironment }] = await Promise.all([import("three"), import("three/examples/jsm/environments/RoomEnvironment.js")]);
        if (cancelled || !box.current) return;
        api.current = buildGuitar(THREE, RoomEnvironment, box.current, latest.current);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      api.current?.dispose();
      api.current = null;
    };
  }, []);

  if (failed) return <div className={`flex items-center justify-center ${props.className ?? ""}`}>{props.fallback}</div>;
  return <div ref={box} role="img" aria-label={props.label} className={`relative ${props.className ?? ""}`} />;
}

type Three = typeof import("three");

export function buildGuitar(THREE: Three, RoomEnvironment: typeof import("three/examples/jsm/environments/RoomEnvironment.js").RoomEnvironment, host: HTMLElement, first: Guitar3DProps): Api {
  const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  // Sharp enough on any screen while cheap enough to draw every frame during a song. If frames still
  // come in slow while playing, the loop steps down to the next ratio (see `adapt`).
  const RATIOS = [Math.min(1.5, window.devicePixelRatio || 1), 1, 0.75];
  let quality = 0;
  renderer.setPixelRatio(RATIOS[0]);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // Shadows are only redrawn when something that casts one moves (a new chord, a resize), not every frame.
  renderer.shadowMap.autoUpdate = false;
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTarget = pmrem.fromScene(room, 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.7;

  const camera = new THREE.PerspectiveCamera(26, 2, 1, 2000);
  const disposables: { dispose(): void }[] = [envTarget, pmrem];
  const own = <X extends { dispose(): void }>(x: X) => (disposables.push(x), x);

  // ---------- Materials ----------
  const std = (o: T.MeshStandardMaterialParameters) => own(new THREE.MeshStandardMaterial(o));
  const topTex = own(spruceTexture(THREE));
  const fbTex = own(rosewoodTexture(THREE));
  const mTop = std({ map: topTex, roughness: 0.32, metalness: 0 });
  const mSide = std({ color: "#3a1b0e", roughness: 0.38 });
  const mNeck = std({ color: "#6b3a1f", roughness: 0.45 });
  const mBoard = std({ map: fbTex, roughness: 0.6 });
  const mBone = std({ color: "#efe6cf", roughness: 0.35 });
  const mFret = std({ color: "#d9dde2", metalness: 1, roughness: 0.22 });
  const mPearl = std({ color: "#f2efe6", roughness: 0.2, metalness: 0.1 });
  const mHead = std({ color: "#1b110b", roughness: 0.22 });
  const mChrome = std({ color: "#e6e9ec", metalness: 1, roughness: 0.18 });
  const mBlack = std({ color: "#0a0a0a", roughness: 0.9 });
  const mGuard = std({ color: "#2a120a", roughness: 0.2 });
  const mRubber = std({ color: "#141414", roughness: 0.7 });
  const mWound = std({ color: "#c9a46a", metalness: 1, roughness: 0.3, emissive: ACCENT, emissiveIntensity: 0 });
  const mPlain = std({ color: "#e4e8ec", metalness: 1, roughness: 0.25, emissive: ACCENT, emissiveIntensity: 0 });
  const stringMats = [0, 1, 2, 3].map(() => mWound.clone()).concat([mPlain.clone(), mPlain.clone()]);
  stringMats.forEach((m) => own(m));
  const mAccent = std({ color: ACCENT, emissive: ACCENT, emissiveIntensity: 0.45, roughness: 0.4 });

  const guitar = new THREE.Group();
  guitar.rotation.z = -0.1;
  scene.add(guitar);

  const add = (geo: T.BufferGeometry, mat: T.Material, parent: T.Object3D = guitar, shadow = true) => {
    own(geo);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = shadow;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const boxAt = (x0: number, x1: number, w: number, z0: number, z1: number, mat: T.Material, parent: T.Object3D = guitar, y = 0) => {
    const m = add(new THREE.BoxGeometry(x1 - x0, w, z1 - z0), mat, parent);
    m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
    return m;
  };
  const between = (a: T.Vector3, b: T.Vector3, r: number, mat: T.Material, parent: T.Object3D = guitar) => {
    const d = new THREE.Vector3().subVectors(b, a);
    const m = add(new THREE.CylinderGeometry(r, r, d.length(), 10, 1), mat, parent);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  };

  // ---------- Body ----------
  const outline: [number, number][] = [
    [35.4, 5.5], [37.2, 10.6], [40.5, 13.4], [45, 14.1], [50, 12.7], [54, 11.9], [58.5, 13.4], [64.5, 17.6], [71, 19.1], [77, 18.2], [82, 14.4], [85, 8], [85.8, 0],
  ];
  const pts = [
    ...outline.map(([x, y]) => new THREE.Vector2(x, y)),
    ...outline
      .slice(0, -1)
      .reverse()
      .map(([x, y]) => new THREE.Vector2(x, -y)),
    new THREE.Vector2(34.9, 0),
  ];
  const curve = new THREE.SplineCurve([...pts, pts[0]]);
  const edge = curve.getPoints(220);
  const bodyShape = new THREE.Shape(edge);
  const DEPTH = 10;
  const BEVEL = 0.5;
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, { depth: DEPTH, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: 0.45, bevelSegments: 4, curveSegments: 64 });
  const body = add(bodyGeo, [mTop, mSide] as unknown as T.Material);
  body.position.z = -(DEPTH + BEVEL);
  topTex.repeat.set(1 / 52, 1 / 40);
  topTex.offset.set(-34.5 / 52, 0.5);

  // Binding along the top edge.
  const bindPath = new THREE.CatmullRomCurve3(edge.map((p) => new THREE.Vector3(p.x, p.y, 0.02)), true);
  add(new THREE.TubeGeometry(bindPath, 400, 0.17, 6, true), mBone, guitar, false);

  // Soundhole, rosette and pickguard.
  const HOLE_X = 50.3;
  const ring = (r0: number, r1: number, mat: T.Material, z: number) => {
    const m = add(new THREE.RingGeometry(r0, r1, 96), mat, guitar, false);
    m.position.set(HOLE_X, 0, z);
  };
  const hole = add(new THREE.CircleGeometry(4.2, 96), std({ color: "#050302", roughness: 1 }), guitar, false);
  hole.position.set(HOLE_X, 0, 0.03);
  ring(4.6, 4.85, mBlack, 0.035);
  ring(5.0, 5.55, std({ color: "#b99a63", roughness: 0.3, metalness: 0.2 }), 0.035);
  ring(5.7, 5.9, mBlack, 0.035);
  const guard = new THREE.Shape();
  guard.absellipse(53.5, 8.6, 6.8, 4.6, 0, Math.PI * 2, false, -0.45);
  const g = add(new THREE.ShapeGeometry(guard, 48), mGuard, guitar, false);
  g.position.z = 0.025;

  // Bridge, saddle and pins.
  const bridgeShape = new THREE.Shape();
  bridgeShape.moveTo(63.4, -7.6);
  bridgeShape.quadraticCurveTo(62.9, 0, 63.4, 7.6);
  bridgeShape.lineTo(66.9, 7.2);
  bridgeShape.quadraticCurveTo(67.4, 0, 66.9, -7.2);
  bridgeShape.closePath();
  add(new THREE.ExtrudeGeometry(bridgeShape, { depth: 1.0, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.15, bevelSegments: 2 }), std({ color: "#24140c", roughness: 0.4 }));
  boxAt(SCALE - 0.18, SCALE + 0.18, 7.4, 1.0, 1.78, mBone);
  for (let i = 0; i < 6; i++) {
    const pin = add(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 16), mBone);
    pin.rotation.x = Math.PI / 2;
    pin.position.set(66.1, stringY(i, SCALE) * 1.05, 1.25);
  }

  // ---------- Neck ----------
  const trapezoid = (x0: number, x1: number) => {
    const s = new THREE.Shape();
    s.moveTo(x0, -fbWidth(x0) / 2);
    s.lineTo(x1, -fbWidth(x1) / 2);
    s.lineTo(x1, fbWidth(x1) / 2);
    s.lineTo(x0, fbWidth(x0) / 2);
    s.closePath();
    return s;
  };
  const neck = add(new THREE.ExtrudeGeometry(trapezoid(-0.5, FB_END), { depth: 2.6, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.2, bevelSegments: 3 }), mNeck);
  neck.position.z = -2.05;
  const board = add(new THREE.ExtrudeGeometry(trapezoid(0, FB_END), { depth: 0.6, bevelEnabled: false }), mBoard);
  board.position.z = FB_TOP - 0.6;
  fbTex.repeat.set(1 / FB_END, 1 / 6);
  fbTex.offset.set(0, 0.5);
  boxAt(-0.5, 0, 4.5, 0.55, 1.55, mBone);
  for (let n = 1; n <= FRETS; n++) {
    const x = fretX(n);
    const f = add(new THREE.CylinderGeometry(0.09, 0.09, fbWidth(x), 8), mFret);
    f.position.set(x, 0, FB_TOP + 0.03);
  }
  for (const [n, y] of [[3, 0], [5, 0], [7, 0], [9, 0], [12, -1.25], [12, 1.25], [15, 0], [17, 0], [19, 0]]) {
    const dot = add(new THREE.CircleGeometry(0.3, 24), mPearl, guitar, false);
    dot.position.set((fretX(n - 1) + fretX(n)) / 2, y, FB_TOP + 0.005);
  }

  // ---------- Headstock ----------
  const head = new THREE.Group();
  head.position.set(-0.5, 0, 1.0);
  head.rotation.y = -0.22;
  guitar.add(head);
  const hs = new THREE.Shape();
  hs.moveTo(0, -2.6);
  hs.lineTo(-15.5, -4.2);
  hs.quadraticCurveTo(-19, -4.4, -19, -2.2);
  hs.quadraticCurveTo(-17.6, 0, -19, 2.2);
  hs.quadraticCurveTo(-19, 4.4, -15.5, 4.2);
  hs.lineTo(0, 2.6);
  hs.closePath();
  const plate = add(new THREE.ExtrudeGeometry(hs, { depth: 1.5, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 2 }), mHead, head);
  plate.position.z = -1.5;
  const POSTS = [-4.2, -8.6, -13];
  const halfW = (x: number) => 2.6 + ((4.2 - 2.6) * -x) / 15.5;
  const postWorld: T.Vector3[] = [];
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? -1 : 1;
    const x = POSTS[i < 3 ? i : 5 - i];
    const y = side * (halfW(x) - 1.05);
    const post = add(new THREE.CylinderGeometry(0.22, 0.26, 1.3, 16), mChrome, head);
    post.rotation.x = Math.PI / 2;
    post.position.set(x, y, 0.6);
    const bush = add(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 20), mChrome, head);
    bush.rotation.x = Math.PI / 2;
    bush.position.set(x, y, 0.06);
    const shaft = add(new THREE.CylinderGeometry(0.16, 0.16, 1.6, 10), mChrome, head);
    shaft.position.set(x, side * (halfW(x) + 0.55), -0.75);
    const button = add(new THREE.SphereGeometry(0.85, 24, 16), mBone, head);
    button.scale.set(0.55, 1, 1.15);
    button.position.set(x, side * (halfW(x) + 1.75), -0.75);
    postWorld.push(new THREE.Vector3(x, y, 0.95));
  }
  head.updateMatrix();
  for (const p of postWorld) p.applyMatrix4(head.matrix);

  // ---------- Strings ----------
  const strings: T.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const a = new THREE.Vector3(0, stringY(i, 0), stringZ(0));
    const b = new THREE.Vector3(SCALE, stringY(i, SCALE), stringZ(SCALE));
    strings.push(between(a, b, GAUGES[i], stringMats[i]));
    between(a, postWorld[i], GAUGES[i], stringMats[i]);
    between(b, new THREE.Vector3(66.1, stringY(i, SCALE) * 1.05, 1.35), GAUGES[i], stringMats[i]);
  }
  const stringBase = strings.map((s) => s.position.clone());

  // ---------- Light, shadow ----------
  const sun = new THREE.DirectionalLight("#fff4e6", 2.1);
  sun.position.set(-25, -35, 90);
  sun.target.position.set(30, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -70;
  sun.shadow.camera.right = 70;
  sun.shadow.camera.top = 45;
  sun.shadow.camera.bottom = -45;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 250;
  sun.shadow.bias = -0.0005;
  sun.shadow.radius = 6;
  guitar.add(sun, sun.target);
  const ground = add(new THREE.PlaneGeometry(400, 300), own(new THREE.ShadowMaterial({ opacity: 0.32 })), guitar, false);
  ground.position.set(30, 0, -11.2);
  ground.castShadow = false;

  // ---------- Markers ----------
  const texCache = new Map<string, T.CanvasTexture>();
  const tex = (kind: string) => {
    let t = texCache.get(kind);
    if (!t) {
      t = own(markerTexture(THREE, kind));
      texCache.set(kind, t);
    }
    return t;
  };
  const mShade = std({ color: "#000000", transparent: true, opacity: 0.35 });
  const temp = (geo: T.BufferGeometry, mat: T.Material, parent: T.Object3D) => {
    const m = new THREE.Mesh(geo, mat);
    parent.add(m);
    return m;
  };
  const mSkin = std({ color: "#d9a07f", roughness: 0.55 });
  const shared = new Set<T.Material>([mAccent, mRubber, mShade, mSkin]);
  const markers = new THREE.Group();
  const ghosts = new THREE.Group();
  /** The fretting hand: one finger per dot, reaching over the far edge of the neck onto its fret. */
  const hand = new THREE.Group();
  guitar.add(markers, ghosts, hand);
  const UP = new THREE.Vector3(0, 1, 0);
  const capsule = (a: T.Vector3, b: T.Vector3, r: number, parent: T.Object3D) => {
    const d = new THREE.Vector3().subVectors(b, a);
    const m = temp(new THREE.CapsuleGeometry(r, Math.max(0.01, d.length()), 6, 14), mSkin, parent);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    m.castShadow = true;
    return m;
  };
  /** A finger from behind the neck, over a knuckle, down to its tip on the string. */
  const finger = (x: number, y: number, r = 0.4) => {
    const tip = new THREE.Vector3(x, y, stringZ(x) + 0.32);
    const edge = fbWidth(x) / 2;
    const knuckle = new THREE.Vector3(x + 0.35, Math.min(edge + 0.6, y + 1.4 + (edge - y) * 0.45), stringZ(x) + 2.1);
    const base = new THREE.Vector3(x + 0.7, edge + 2.6, FB_TOP + 0.4);
    capsule(tip, knuckle, r, hand);
    capsule(knuckle, base, r * 1.12, hand);
  };
  /** The strumming hand: a pick held over the strings by the soundhole. */
  const STRUM_X = 47.5;
  const picker = new THREE.Group();
  guitar.add(picker);
  {
    const pick = add(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 3), mAccent, picker);
    pick.rotation.x = Math.PI / 2;
    const thumb = new THREE.Vector3(0.9, 0.3, 1.6);
    const tm = add(new THREE.CapsuleGeometry(0.5, thumb.length(), 6, 14), mSkin, picker);
    tm.position.copy(thumb).multiplyScalar(0.5).setZ(thumb.z * 0.5 + 0.2);
    tm.quaternion.setFromUnitVectors(UP, thumb.clone().normalize());
  }
  const pickTop = stringY(0, STRUM_X) - 0.9;
  const pickBottom = stringY(5, STRUM_X) + 0.9;
  picker.position.set(STRUM_X, pickTop, stringZ(STRUM_X) + 0.55);
  picker.visible = false;
  const sprite = (kind: string, x: number, y: number, z: number, size: number, opacity = 1) => {
    const mat = new THREE.SpriteMaterial({ map: tex(kind), depthTest: false, depthWrite: false, transparent: true, opacity });
    const s = new THREE.Sprite(mat);
    s.position.set(x, y, z);
    s.scale.set(size, size, 1);
    s.renderOrder = 10;
    s.userData.size = size;
    return s;
  };
  const clear = (grp: T.Group) => {
    for (const c of [...grp.children]) {
      grp.remove(c);
      const m = c as T.Mesh | T.Sprite;
      if ("geometry" in m && m.geometry && !(m instanceof THREE.Sprite)) m.geometry.dispose();
      const mat = m.material as T.Material;
      if (mat && !shared.has(mat)) mat.dispose();
    }
  };
  let dotXs: number[] = [];

  const drawChord = (f: Fingering | null, capo: number) => {
    renderer.shadowMap.needsUpdate = true;
    clear(markers);
    clear(hand);
    picker.visible = !!f;
    dotXs = [];
    born = performance.now();
    if (capo > 0) {
      const x = fretX(capo) - 0.55;
      const bar = temp(new THREE.BoxGeometry(1.0, fbWidth(x) + 1.4, 0.9), mRubber, markers);
      bar.position.set(x, 0, FB_TOP + 0.75);
      dotXs.push(x);
    }
    stringMats.forEach((m, i) => {
      const used = f ? f.frets[i] !== null : true;
      m.emissiveIntensity = f && used ? 0.12 : 0;
      m.transparent = !used;
      m.opacity = used ? 1 : 0.35;
      m.needsUpdate = true;
    });
    if (!f) return;
    const markX = capo > 0 ? fretX(capo) - 1.7 : -1.6;
    f.frets.forEach((fr, i) => {
      if (fr === null) markers.add(sprite("muted", markX, stringY(i, 0) * 1.05, 2.2, 0.72));
      else if (fr === 0) markers.add(sprite("open", markX, stringY(i, 0) * 1.05, 2.2, 0.72));
    });
    if (f.barre) {
      const fr = f.barre.fret + capo;
      const x = dotX(fr);
      const y0 = stringY(f.barre.from, x);
      const y1 = stringY(f.barre.to, x);
      const len = Math.abs(y1 - y0);
      const bar = temp(new THREE.CapsuleGeometry(0.34, len, 6, 16), mAccent, markers);
      bar.position.set(x, (y0 + y1) / 2, stringZ(x) + 0.25);
      markers.add(sprite("1", x, y0, stringZ(x) + 0.45, MARK));
      // The index finger lies across the strings and wraps over the far edge.
      const edge = fbWidth(x) / 2;
      capsule(new THREE.Vector3(x - 0.2, Math.max(y0, y1), stringZ(x) + 0.55), new THREE.Vector3(x - 0.2, edge + 1.6, FB_TOP + 0.5), 0.42, hand);
      dotXs.push(x);
    }
    for (const d of f.dots) {
      const x = dotX(d.fret + capo);
      markers.add(sprite(String(d.finger), x, stringY(d.string, x), stringZ(x) + 0.45, MARK));
      finger(x, stringY(d.string, x));
      const shadow = temp(new THREE.CircleGeometry(0.34, 24), mShade, markers);
      shadow.position.set(x + 0.08, stringY(d.string, x) - 0.08, FB_TOP + 0.01);
      dotXs.push(x);
    }
  };
  const drawGhost = (f: Fingering | null, capo: number, show: boolean) => {
    clear(ghosts);
    if (!f || !show) return;
    if (f.barre) {
      const x = dotX(f.barre.fret + capo);
      for (let s = f.barre.from; s <= f.barre.to; s++) ghosts.add(sprite("ghost", x, stringY(s, x), stringZ(x) + 0.42, MARK * 0.95, 0.85));
    }
    for (const d of f.dots) {
      const x = dotX(d.fret + capo);
      ghosts.add(sprite("ghost", x, stringY(d.string, x), stringZ(x) + 0.42, MARK * 0.95, 0.85));
    }
  };

  // ---------- Camera framing ----------
  const VIEW = new THREE.Vector3(0, -Math.sin(0.55), Math.cos(0.55)).normalize();
  const cam = { x: 26, d: 260 };
  const goal = { x: 26, d: 260 };
  let width = 1;
  let height = 1;
  const frame = (p: Guitar3DProps) => {
    const narrow = width < 640;
    const close = p.close || narrow;
    const tanH = Math.tan(((camera.fov / 2) * Math.PI) / 180);
    const aspect = width / Math.max(1, height);
    let x0: number;
    let x1: number;
    let h: number;
    if (!close) {
      x0 = -20;
      x1 = 87;
      h = 42;
    } else {
      const xs = dotXs.length ? dotXs : [fretX(1), fretX(3)];
      x0 = Math.min(...xs) - (narrow ? 4.5 : 9);
      x1 = Math.max(...xs) + (narrow ? 4.5 : 7);
      const minW = Math.min(60, width / 32);
      if (x1 - x0 < minW) {
        const c = (x0 + x1) / 2;
        x0 = Math.max(-19, c - minW / 2);
        x1 = x0 + minW;
      }
      h = 10;
    }
    const gx = (x0 + x1) / 2;
    const gd = Math.max(((x1 - x0) / 2 / (tanH * aspect)) * 1.06, (h / 2 / tanH) * 1.05);
    if (Math.abs(gx - goal.x) < 1e-4 && Math.abs(gd - goal.d) < 1e-4) return;
    goal.x = gx;
    goal.d = gd;
    kick();
  };
  const place = () => {
    const target = new THREE.Vector3(cam.x, 0, 0.8);
    guitar.updateMatrixWorld();
    target.applyMatrix4(guitar.matrixWorld);
    camera.position.copy(target).addScaledVector(VIEW, cam.d);
    camera.up.set(0, 1, 0);
    camera.lookAt(target);
  };

  // ---------- Loop ----------
  let born = 0;
  let strumAt = -1e9;
  let strumDown = true;
  let strumAmp = 1;
  let lastStroke = -1;
  /** Which stroke the song is on: 2 per beat (down on the beat, up halfway), -1 before the first. */
  const strokeAt = (beats: readonly number[], at: number) => {
    let lo = 0;
    let hi = beats.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (beats[mid] <= at) lo = mid + 1;
      else hi = mid;
    }
    const i = lo - 1;
    if (i < 0) return -1;
    const gap = i + 1 < beats.length ? beats[i + 1] - beats[i] : i > 0 ? beats[i] - beats[i - 1] : 0.5;
    return i * 2 + (at - beats[i] >= gap / 2 ? 1 : 0);
  };
  let raf = 0;
  /** Set when something changed outside the loop and the next frame must be drawn. */
  let dirty = true;
  const kick = () => {
    dirty = true;
    if (!raf) raf = requestAnimationFrame(tick);
  };
  let lastDraw = 0;
  let avg = 16;
  let samples = 0;
  /** Drop the pixel ratio a step if frames keep taking longer than ~24 ms while playing. */
  const adapt = (t: number) => {
    const dt = t - lastDraw;
    lastDraw = t;
    if (!prev.playing || dt > 100) return;
    avg = avg * 0.95 + dt * 0.05;
    if (++samples < 90 || avg < 24 || quality >= RATIOS.length - 1) return;
    quality++;
    renderer.setPixelRatio(RATIOS[quality]);
    renderer.setSize(width, height, false);
    samples = 0;
    avg = 16;
  };
  const tick = () => {
    raf = 0;
    const t = performance.now();
    let busy = false;
    if (prev.playing) {
      const stroke = strokeAt(prev.beats, prev.songTime());
      // Strum only on the next stroke in order; a jump (seek, loop) just resyncs.
      if (stroke >= 0 && stroke === lastStroke + 1) {
        strumAt = t;
        strumDown = stroke % 2 === 0;
        strumAmp = strumDown ? 1 : 0.55;
      }
      lastStroke = stroke;
    }
    const k = reduced ? 1 : 0.14;
    cam.x += (goal.x - cam.x) * k;
    cam.d += (goal.d - cam.d) * k;
    if (Math.abs(goal.x - cam.x) > 0.02 || Math.abs(goal.d - cam.d) > 0.05) busy = true;
    else {
      cam.x = goal.x;
      cam.d = goal.d;
    }
    const age = (t - born) / 220;
    const pop = reduced || age >= 1 ? 1 : 0.55 + 0.45 * easeOutBack(age);
    if (age < 1 && !reduced) {
      busy = true;
      renderer.shadowMap.needsUpdate = true;
    }
    const st = (t - strumAt) / 1000;
    // On each beat the fingers press down: the dots dip and come back.
    const press = reduced || st >= 0.25 || !strumDown ? 1 : 1 - 0.14 * Math.sin((st / 0.25) * Math.PI);
    if (st < 0.25 && !reduced) busy = true;
    for (const c of markers.children) if (c instanceof THREE.Sprite) c.scale.setScalar(c.userData.size * pop * press).setZ(1);
    // The fingers come down onto a new chord, and press a little on each down-strum.
    hand.position.z = (reduced || age >= 1 ? 0 : 1.6 * (1 - age) ** 2) - (1 - press) * 1.2;
    // The pick sweeps across the strings: down from the thick string, up from the thin one.
    const sweep = reduced ? 1 : Math.min(1, Math.max(0, st / 0.13));
    picker.position.y = strumDown ? pickTop + (pickBottom - pickTop) * sweep : pickBottom + (pickTop - pickBottom) * sweep;
    if (sweep < 1) busy = true;
    // Strum: the played strings are hit one after another, light up and ring out.
    strings.forEach((s, i) => {
      s.position.copy(stringBase[i]);
      const played = stringMats[i].opacity === 1;
      const si = st - (strumDown ? i : 5 - i) * 0.024;
      let glow = 0;
      if (played && si >= 0 && si < 0.6) {
        glow = strumAmp * Math.exp(-si * 6);
        if (!reduced) s.position.y += Math.sin(si * 2 * Math.PI * (22 - i * 1.5) + i) * 0.12 * glow;
        busy = true;
      } else if (played && si < 0 && st < 1) busy = true;
      stringMats[i].emissiveIntensity = (played && prev.chord >= 0 ? 0.12 : 0) + glow * 1.4;
    });
    // While a song plays the loop keeps checking for the next beat, but only draws when something moves.
    if (dirty || busy) {
      dirty = false;
      place();
      renderer.render(scene, camera);
      adapt(t);
    }
    if (busy || prev.playing) raf = requestAnimationFrame(tick);
  };

  const resize = () => {
    const r = host.getBoundingClientRect();
    width = Math.max(1, Math.round(r.width));
    height = Math.max(1, Math.round(r.height));
    renderer.setSize(width, height, false);
    renderer.shadowMap.needsUpdate = true;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    frame(prev);
    kick();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  let prev = first;
  let prevKey = "";
  let prevGhost = "";
  const update = (p: Guitar3DProps) => {
    const key = `${p.chord}|${p.capo}`;
    if (key !== prevKey) {
      prevKey = key;
      drawChord(fingeringFor(p.chord), p.capo);
      kick();
    }
    const gk = `${p.next}|${p.capo}|${p.showNext && p.next !== p.chord}`;
    if (gk !== prevGhost) {
      prevGhost = gk;
      drawGhost(fingeringFor(p.next), p.capo, p.showNext && p.next !== p.chord);
      kick();
    }
    if (p.playing !== prev.playing) kick();
    if (p.playing && !prev.playing) {
      // Resync on play so the first stroke after a pause or seek isn't a jump.
      lastStroke = strokeAt(p.beats, p.songTime()) - 1;
      kick();
    }
    prev = p;
    frame(p);
  };
  update(first);
  resize();
  cam.x = goal.x;
  cam.d = goal.d;
  kick();

  return {
    update,
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      clear(markers);
      clear(ghosts);
      clear(hand);
      for (const d of disposables) d.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

function easeOutBack(t: number) {
  const c = 1.9;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

/** Spruce top: honey-coloured wood with fine grain along the guitar and a soft darker edge. */
function spruceTexture(THREE: Three) {
  const [c, g] = canvas(1024, 768);
  g.fillStyle = "#e3bb7e";
  g.fillRect(0, 0, 1024, 768);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < 768; y += 1 + rnd() * 3) {
    g.fillStyle = `rgba(${150 + rnd() * 30},${95 + rnd() * 20},${40 + rnd() * 15},${0.05 + rnd() * 0.16})`;
    g.fillRect(0, y, 1024, 0.6 + rnd() * 1.6);
  }
  const burst = g.createRadialGradient(560, 384, 200, 560, 384, 640);
  burst.addColorStop(0, "rgba(90,40,10,0)");
  burst.addColorStop(0.7, "rgba(90,40,10,0.18)");
  burst.addColorStop(1, "rgba(60,22,5,0.7)");
  g.fillStyle = burst;
  g.fillRect(0, 0, 1024, 768);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Rosewood fretboard: dark brown with streaks along the neck. */
function rosewoodTexture(THREE: Three) {
  const [c, g] = canvas(1024, 128);
  g.fillStyle = "#2a1710";
  g.fillRect(0, 0, 1024, 128);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(${70 + rnd() * 40},${35 + rnd() * 20},${20 + rnd() * 10},${0.1 + rnd() * 0.25})`;
    g.fillRect(0, rnd() * 128, 1024, 0.5 + rnd() * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Marker faces: a finger number on a green dot, ○ play open, × don't play, or a ghost ring for the next chord. */
function markerTexture(THREE: Three, kind: string) {
  const [c, g] = canvas(128, 128);
  g.lineWidth = 8;
  if (kind === "ghost") {
    g.strokeStyle = "rgba(255,255,255,0.95)";
    g.lineWidth = 10;
    g.setLineDash([16, 10]);
    g.beginPath();
    g.arc(64, 64, 52, 0, Math.PI * 2);
    g.stroke();
  } else if (kind === "open") {
    g.fillStyle = "rgba(9,10,10,0.6)";
    g.beginPath();
    g.arc(64, 64, 58, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = ACCENT;
    g.lineWidth = 14;
    g.beginPath();
    g.arc(64, 64, 34, 0, Math.PI * 2);
    g.stroke();
  } else if (kind === "muted") {
    g.fillStyle = "rgba(9,10,10,0.6)";
    g.beginPath();
    g.arc(64, 64, 58, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#ff6b6b";
    g.lineWidth = 14;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(40, 40);
    g.lineTo(88, 88);
    g.moveTo(88, 40);
    g.lineTo(40, 88);
    g.stroke();
  } else {
    g.fillStyle = ACCENT;
    g.strokeStyle = INK;
    g.beginPath();
    g.arc(64, 64, 58, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = INK;
    g.font = "800 76px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(kind, 64, 69);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
