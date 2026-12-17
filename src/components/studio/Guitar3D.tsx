"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type * as T from "three";
import { fingeringFor, type Fingering } from "@/lib/studio/fingering";
import type { ChordCode } from "@/lib/studio/theory";

/**
 * A 3D acoustic guitar (three.js, built from code, no model files) lying across the screen at a slight
 * incline, low E string nearest the viewer, with a fretting hand that plays the current chord: fingertips
 * press the strings down onto the frets, and on a chord change the fingers lift, travel and press again.
 * A soft green glow marks each pressed note and × marks strings to skip. Rendered only when something moves.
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
const ACCENT = "#39ff88";
/** Where a finger goes between two frets: just behind the higher fret, like a real hand. */
const dotX = (fret: number) => fretX(fret - 1) + 0.62 * (fretX(fret) - fretX(fret - 1));
const GAUGES = [0.07, 0.058, 0.047, 0.036, 0.022, 0.017];
/**
 * Pointer, middle, ring and little finger: bone lengths (knuckle to middle joint, to last joint, to tip) and
 * thickness at each joint in cm, and where each knuckle sits on the hand (x along the neck, y across it).
 */
export const FINGERS = [
  { len: [4.2, 2.5, 2.0], r: [0.8, 0.72, 0.66], kx: -2.7, ky: 0 },
  { len: [4.7, 2.8, 2.2], r: [0.82, 0.74, 0.68], kx: -0.9, ky: -0.1 },
  { len: [4.4, 2.6, 2.1], r: [0.78, 0.7, 0.64], kx: 0.9, ky: 0 },
  { len: [3.5, 2.1, 1.8], r: [0.7, 0.63, 0.58], kx: 2.6, ky: 0.35 },
] as const;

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
  // Each string is two pieces that meet where a finger holds it down: nut to fingertip, and fingertip to saddle.
  // A held string bends down onto the fret; only the sounding piece shimmers, and only when it is strummed.
  const UP = new THREE.Vector3(0, 1, 0);
  const tmp = new THREE.Vector3();
  /** Stretch a unit-height, y-axis mesh (a cylinder) from a to b. */
  const stretch = (m: T.Object3D, a: T.Vector3, b: T.Vector3) => {
    tmp.subVectors(b, a);
    const len = tmp.length();
    m.position.copy(a).addScaledVector(tmp, 0.5);
    if (len > 1e-6) m.quaternion.setFromUnitVectors(UP, tmp.divideScalar(len));
    m.scale.y = Math.max(1e-4, len);
  };
  const nutEnd = (i: number) => new THREE.Vector3(0, stringY(i, 0), stringZ(0));
  const saddleEnd = (i: number) => new THREE.Vector3(SCALE, stringY(i, SCALE), stringZ(SCALE));
  const strNut: T.Mesh[] = [];
  const strRing: T.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const geo = own(new THREE.CylinderGeometry(GAUGES[i], GAUGES[i], 1, 8, 1, true));
    for (const list of [strNut, strRing]) {
      const m = new THREE.Mesh(geo, stringMats[i]);
      m.castShadow = true;
      guitar.add(m);
      list.push(m);
    }
    between(nutEnd(i), postWorld[i], GAUGES[i], stringMats[i]);
    between(saddleEnd(i), new THREE.Vector3(66.1, stringY(i, SCALE) * 1.05, 1.35), GAUGES[i], stringMats[i]);
  }
  /** Where each string is held down (x), before and after a chord change; null rings open. */
  let pressFrom: (number | null)[] = [null, null, null, null, null, null];
  let pressTo: (number | null)[] = [...pressFrom];
  const pressPoint = new THREE.Vector3();
  /** Lay the strings for a chord change that is `e` (0 to 1) of the way through. */
  const layStrings = (e: number) => {
    for (let i = 0; i < 6; i++) {
      const a = pressFrom[i];
      const b = pressTo[i];
      // The old note lets go, then the new one presses down; a note that stays put just stays down.
      const x = a === b ? a : e < 0.5 ? a : b;
      const depth = a === b ? (a === null ? 0 : 1) : e < 0.5 ? (a === null ? 0 : 1 - 2 * e) : b === null ? 0 : 2 * e - 1;
      const px = x ?? SCALE / 2;
      const rest = stringZ(px);
      pressPoint.set(px, stringY(i, px), rest + (FB_TOP + 0.1 + GAUGES[i] - rest) * depth);
      stretch(strNut[i], nutEnd(i), pressPoint);
      stretch(strRing[i], pressPoint, saddleEnd(i));
    }
  };
  layStrings(1);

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

  // ---------- Marks: a soft glow where each finger presses, × on strings to skip, rings for the next chord ----------
  const texCache = new Map<string, T.CanvasTexture>();
  const tex = (kind: string) => {
    let t = texCache.get(kind);
    if (!t) {
      t = own(markerTexture(THREE, kind));
      texCache.set(kind, t);
    }
    return t;
  };
  const mGlow = own(new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.55, depthWrite: false }));
  const temp = (geo: T.BufferGeometry, mat: T.Material, parent: T.Object3D) => {
    const m = new THREE.Mesh(geo, mat);
    parent.add(m);
    return m;
  };
  const shared = new Set<T.Material>([mGlow, mRubber]);
  const markers = new THREE.Group();
  const ghosts = new THREE.Group();
  guitar.add(markers, ghosts);
  const sprite = (kind: string, x: number, y: number, z: number, size: number, opacity = 1) => {
    const mat = new THREE.SpriteMaterial({ map: tex(kind), depthTest: false, depthWrite: false, transparent: true, opacity });
    const s = new THREE.Sprite(mat);
    s.position.set(x, y, z);
    s.scale.set(size, size, 1);
    s.renderOrder = 10;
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
  const glow = (x: number, y0: number, y1: number) => {
    const len = Math.abs(y1 - y0);
    const m = temp(len > 0 ? new THREE.CapsuleGeometry(0.62, len, 4, 16) : new THREE.CircleGeometry(0.62, 28), mGlow, markers);
    m.name = "press";
    m.position.set(x, (y0 + y1) / 2, FB_TOP + 0.015);
    if (len > 0) m.scale.z = 0.02;
    m.renderOrder = 2;
  };

  // ---------- The fretting hand ----------
  // A hand built from code: palm and wrist behind the far edge of the neck, four fingers that arch over the
  // fretboard and press down with their tips, like a player's hand seen from the front.
  const mSkin = std({ color: "#d9a184", roughness: 0.58 });
  const mNail = std({ color: "#f1cfc0", roughness: 0.25 });
  const ball = own(new THREE.SphereGeometry(1, 24, 16));
  const hand = new THREE.Group();
  guitar.add(hand);
  const part = (geo: T.BufferGeometry, mat: T.Material) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    m.name = "hand";
    hand.add(m);
    return m;
  };
  const tube = (r0: number, r1: number) => own(new THREE.CylinderGeometry(r1, r0, 1, 18, 1, true));
  const rig = FINGERS.map((f) => {
    const radii = [f.r[0], f.r[1], f.r[2], f.r[2] * 0.92];
    return {
      bones: [0, 1, 2].map((s) => part(tube(radii[s], radii[s + 1]), mSkin)),
      joints: radii.map((r) => {
        const m = part(ball, mSkin);
        m.scale.setScalar(r);
        return m;
      }),
      nail: part(ball, mNail),
    };
  });
  const palm = part(ball, mSkin);
  const wrist = part(tube(2.15, 2.4), mSkin);
  const thumb = [part(tube(0.95, 0.85), mSkin), part(tube(0.85, 0.75), mSkin)];
  const thumbJoints = [0.95, 0.85, 0.75].map((r) => {
    const m = part(ball, mSkin);
    m.scale.setScalar(r);
    return m;
  });

  interface Pose {
    /** Per finger: knuckle, middle joint, last joint, tip. */
    joints: T.Vector3[][];
    /** Which fingers move to a new place in this change (they lift on the way). */
    moves: boolean[];
    hx: number;
    ky: number;
  }
  const kz = FB_TOP - 0.3;
  const knuckle = (k: number, hx: number, ky: number) => new THREE.Vector3(hx + FINGERS[k].kx, ky + FINGERS[k].ky, kz);
  const restTip = (K: T.Vector3) => new THREE.Vector3(K.x + 0.2, K.y - 3.4, FB_TOP + 2.1);
  const REST_DIR = new THREE.Vector3(0, 0.9, 1).normalize();
  const press = (K: T.Vector3, tip: T.Vector3) => new THREE.Vector3((K.x - tip.x) * 0.08, 0.45, 1).normalize();
  const poseFor = (f: Fingering | null, capo: number): Pose => {
    const tips: (T.Vector3 | null)[] = [null, null, null, null];
    let barre: { x: number; lo: number; hi: number } | null = null;
    if (f?.barre) {
      const x = dotX(f.barre.fret + capo);
      const a = stringY(f.barre.from, x);
      const b = stringY(f.barre.to, x);
      barre = { x: x - 0.1, lo: Math.min(a, b), hi: Math.max(a, b) };
    }
    if (f)
      for (const d of f.dots) {
        const k = d.finger - 1;
        if (k < 0 || k > 3 || tips[k] || (barre && k === 0)) continue;
        const x = dotX(d.fret + capo);
        tips[k] = new THREE.Vector3(x, stringY(d.string, x) + 0.12, FB_TOP + 0.12 + FINGERS[k].r[2] * 0.92);
      }
    // The hand sits along the neck so each knuckle is behind its finger.
    let sum = 0;
    let n = 0;
    tips.forEach((t, k) => {
      if (t) {
        sum += t.x - FINGERS[k].kx;
        n++;
      }
    });
    if (barre) {
      sum += barre.x - FINGERS[0].kx;
      n++;
    }
    const hx = n ? sum / n : dotX(2 + capo) - FINGERS[1].kx;
    // The knuckles sit as far behind the neck as the fingers allow, so each finger reaches its note with a
    // gentle arch (about nine tenths stretched), the way a relaxed hand does.
    const edge = fbWidth(hx) / 2;
    let ky = edge;
    for (let step = 0; step <= 24; step++) {
      ky = edge + 3.6 - step * 0.25;
      const ok = tips.every((t, k) => {
        if (!t) return true;
        const L = FINGERS[k].len;
        const dip = t.clone().addScaledVector(press(knuckle(k, hx, ky), t), L[2]);
        return dip.distanceTo(knuckle(k, hx, ky)) <= (L[0] + L[1]) * 0.92;
      });
      if (ok) break;
    }
    const joints = FINGERS.map((spec, k) => {
      const K = knuckle(k, hx, ky);
      if (k === 0 && barre) {
        // The pointer finger lies flat across the barred strings.
        const T0 = new THREE.Vector3(barre.x, barre.lo - 0.35, FB_TOP + 0.12 + spec.r[2]);
        const P = new THREE.Vector3(barre.x, Math.min(K.y - 1.3, barre.hi + 1.2), FB_TOP + 0.2 + spec.r[1]);
        const D = T0.clone().lerp(P, spec.len[2] / (spec.len[1] + spec.len[2]));
        return [K, P, D, T0];
      }
      const t = tips[k];
      return fingerJoints(THREE, K, t ?? restTip(K), spec.len, t ? press(K, t) : REST_DIR);
    });
    return { joints, moves: [false, false, false, false], hx, ky };
  };
  const basis = new THREE.Matrix4();
  const along = new THREE.Vector3();
  const back = new THREE.Vector3();
  const side = new THREE.Vector3();
  const W = new THREE.Vector3(0, 0.62, -1).normalize();
  const palmX = new THREE.Vector3(1, 0, 0);
  const palmZ = new THREE.Vector3().crossVectors(palmX, W);
  const lerped = FINGERS.map(() => [0, 1, 2, 3].map(() => new THREE.Vector3()));
  const center = new THREE.Vector3();
  const showHand = (joints: T.Vector3[][]) => {
    rig.forEach((r, k) => {
      const j = joints[k];
      r.bones.forEach((b, s) => stretch(b, j[s], j[s + 1]));
      r.joints.forEach((m, s) => m.position.copy(j[s]));
      // The nail sits on the back of the fingertip, facing away from the palm.
      along.subVectors(j[3], j[2]).normalize();
      back.set(0, -1, 0.3).addScaledVector(along, -back.dot(along)).normalize();
      side.crossVectors(back, along);
      basis.makeBasis(side, back, along);
      r.nail.quaternion.setFromRotationMatrix(basis);
      const tipR = FINGERS[k].r[2] * 0.92;
      r.nail.position.copy(j[3]).addScaledVector(along, -FINGERS[k].len[2] * 0.32).addScaledVector(back, tipR * 0.8);
      r.nail.scale.set(tipR * 0.66, 0.12, FINGERS[k].len[2] * 0.34);
    });
    center.set(0, 0, 0);
    for (const j of joints) center.add(j[0]);
    center.multiplyScalar(0.25).addScaledVector(W, 3.9);
    basis.makeBasis(palmX, W, palmZ);
    palm.quaternion.setFromRotationMatrix(basis);
    palm.position.copy(center);
    palm.scale.set(4.5, 4.6, 1.7);
    stretch(wrist, center.clone().addScaledVector(W, 2.6), center.clone().addScaledVector(W, 16));
    // The thumb wraps round the back of the neck, out of sight but for its shadow.
    const t0 = center.clone().add(new THREE.Vector3(-3, -0.6, -0.4)).addScaledVector(W, 1.5);
    const t1 = new THREE.Vector3(center.x - 3.4, 1.4, -2.9);
    const t2 = new THREE.Vector3(center.x - 2.6, -0.6, -3.1);
    stretch(thumb[0], t0, t1);
    stretch(thumb[1], t1, t2);
    [t0, t1, t2].forEach((p, i) => thumbJoints[i].position.copy(p));
  };
  let poseA = poseFor(null, 0);
  let poseB = poseA;
  poseA.joints.forEach((j, k) => j.forEach((v, s) => lerped[k][s].copy(v)));
  let moveAt = -1e9;
  const MOVE = 210;

  let dotXs: number[] = [];
  const drawChord = (f: Fingering | null, capo: number) => {
    renderer.shadowMap.needsUpdate = true;
    clear(markers);
    dotXs = [];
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
      m.opacity = used ? 1 : 0.3;
      m.needsUpdate = true;
    });
    // Where each string is held: the highest fret on it, or the capo.
    const now = performance.now();
    const e = Math.min(1, (now - moveAt) / MOVE);
    pressFrom = pressTo.map((b, i) => (e >= 0.5 ? b : pressFrom[i]));
    pressTo = [0, 1, 2, 3, 4, 5].map((i) => {
      const fr = f?.frets[i];
      if (fr && fr > 0) return dotX(fr + capo);
      return capo > 0 ? fretX(capo) - 0.55 : null;
    });
    // The hand moves from wherever it is now.
    const from = FINGERS.map((_, k) => lerped[k].map((v) => v.clone()));
    const next = poseFor(f, capo);
    next.moves = next.joints.map((j, k) => j[3].distanceTo(from[k][3]) > 0.4);
    poseA = { ...poseB, joints: from };
    poseB = next;
    moveAt = now;
    settled = false;
    if (f) {
      const markX = capo > 0 ? fretX(capo) - 1.7 : -1.6;
      f.frets.forEach((fr, i) => {
        if (fr === null) markers.add(sprite("muted", markX, stringY(i, 0) * 1.05, 2.2, 0.55, 0.85));
      });
      if (f.barre) {
        const x = dotX(f.barre.fret + capo);
        glow(x, stringY(f.barre.from, x), stringY(f.barre.to, x));
        dotXs.push(x);
      }
      for (const d of f.dots) {
        const x = dotX(d.fret + capo);
        glow(x, stringY(d.string, x), stringY(d.string, x));
        dotXs.push(x);
      }
    }
  };
  const drawGhost = (f: Fingering | null, capo: number, show: boolean) => {
    clear(ghosts);
    if (!f || !show) return;
    if (f.barre) {
      const x = dotX(f.barre.fret + capo);
      for (let s = f.barre.from; s <= f.barre.to; s++) ghosts.add(sprite("ghost", x, stringY(s, x), stringZ(x) + 0.42, 0.62, 0.5));
    }
    for (const d of f.dots) {
      const x = dotX(d.fret + capo);
      ghosts.add(sprite("ghost", x, stringY(d.string, x), stringZ(x) + 0.42, 0.62, 0.5));
    }
  };

  // ---------- Camera framing ----------
  const VIEW = new THREE.Vector3(0, -Math.sin(0.72), Math.cos(0.72)).normalize();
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
      x0 = Math.min(...xs) - (narrow ? 5 : 9);
      x1 = Math.max(...xs) + (narrow ? 5 : 8);
      const minW = Math.min(60, width / 32);
      if (x1 - x0 < minW) {
        const c = (x0 + x1) / 2;
        x0 = Math.max(-19, c - minW / 2);
        x1 = x0 + minW;
      }
      h = 13;
    }
    const gx = (x0 + x1) / 2;
    const gd = Math.max(((x1 - x0) / 2 / (tanH * aspect)) * 1.06, (h / 2 / tanH) * 1.05);
    if (Math.abs(gx - goal.x) < 1e-4 && Math.abs(gd - goal.d) < 1e-4) return;
    goal.x = gx;
    goal.d = gd;
    kick();
  };
  const place = () => {
    const target = new THREE.Vector3(cam.x, 0.6, 0.8);
    guitar.updateMatrixWorld();
    target.applyMatrix4(guitar.matrixWorld);
    camera.position.copy(target).addScaledVector(VIEW, cam.d);
    camera.up.set(0, 1, 0);
    camera.lookAt(target);
  };

  // ---------- Loop ----------
  let strumAt = -1e9;
  let lastBeat = -1;
  /** Which beat the song is on, -1 before the first. */
  const beatAt = (beats: readonly number[], at: number) => {
    let lo = 0;
    let hi = beats.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (beats[mid] <= at) lo = mid + 1;
      else hi = mid;
    }
    return lo - 1;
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
  let settled = false;
  const tick = () => {
    raf = 0;
    const t = performance.now();
    let busy = false;
    if (prev.playing) {
      const beat = beatAt(prev.beats, prev.songTime());
      // One down-strum on each beat; a jump (seek, loop) just resyncs.
      if (beat >= 0 && beat === lastBeat + 1) strumAt = t;
      lastBeat = beat;
    }
    const k = reduced ? 1 : 0.14;
    cam.x += (goal.x - cam.x) * k;
    cam.d += (goal.d - cam.d) * k;
    if (Math.abs(goal.x - cam.x) > 0.02 || Math.abs(goal.d - cam.d) > 0.05) busy = true;
    else {
      cam.x = goal.x;
      cam.d = goal.d;
    }
    // Chord change: the fingers lift off, travel and press down on the new notes.
    const raw = reduced ? 1 : Math.min(1, Math.max(0, (t - moveAt) / MOVE));
    if (raw < 1 || !settled) {
      const e = raw * raw * (3 - 2 * raw);
      const lift = Math.sin(Math.PI * raw) * 1.4;
      FINGERS.forEach((_, f) => {
        for (let s = 0; s < 4; s++) {
          lerped[f][s].lerpVectors(poseA.joints[f][s], poseB.joints[f][s], e);
          if (poseB.moves[f] && s > 0) lerped[f][s].z += lift * [0, 0.55, 0.85, 1][s];
        }
      });
      showHand(lerped);
      layStrings(raw);
      renderer.shadowMap.needsUpdate = true;
      settled = raw >= 1;
      busy = true;
    }
    // Strum: the played strings are hit one after another from the thick string, glow and shimmer briefly.
    const st = (t - strumAt) / 1000;
    strRing.forEach((s, i) => {
      const played = stringMats[i].opacity === 1;
      const si = st - i * 0.02;
      let ring = 0;
      if (played && si >= 0 && si < 0.45) {
        ring = Math.exp(-si * 8);
        busy = true;
      } else if (played && si < 0 && st < 0.2) busy = true;
      const blur = reduced ? 1 : 1 + 1.3 * ring * (0.5 + 0.5 * Math.sin(si * 190 + i));
      s.scale.x = blur;
      s.scale.z = blur;
      stringMats[i].emissiveIntensity = (played && prev.chord >= 0 ? 0.12 : 0) + ring * 1.1;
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
      lastBeat = beatAt(p.beats, p.songTime()) - 1;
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
      for (const d of disposables) d.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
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

/** Marker faces: × don't play this string, or a dashed ring for where the next chord goes. */
function markerTexture(THREE: Three, kind: string) {
  const [c, g] = canvas(128, 128);
  if (kind === "ghost") {
    g.strokeStyle = "rgba(255,255,255,0.95)";
    g.lineWidth = 10;
    g.setLineDash([16, 10]);
    g.beginPath();
    g.arc(64, 64, 52, 0, Math.PI * 2);
    g.stroke();
  } else {
    g.strokeStyle = "#ff8a8a";
    g.lineWidth = 16;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(38, 38);
    g.lineTo(90, 90);
    g.moveTo(90, 38);
    g.lineTo(38, 90);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Bend one finger so its tip lands on `tip`: the last bone points along `tipDir` (from the tip back up the
 * finger, nearly straight up when pressing), and the other two bend upward over the strings like an arch.
 * Returns knuckle, middle joint, last joint and tip. If the tip is out of reach the finger stretches toward it.
 */
export function fingerJoints(THREE: Three, knuckle: T.Vector3, tip: T.Vector3, len: readonly number[], tipDir: T.Vector3): T.Vector3[] {
  const [l1, l2, l3] = len;
  const dip = tip.clone().addScaledVector(tipDir, l3);
  const toDip = new THREE.Vector3().subVectors(dip, knuckle);
  let dist = toDip.length();
  const dir = toDip.divideScalar(Math.max(1e-6, dist));
  dist = Math.min(Math.max(dist, Math.abs(l1 - l2) + 0.05), l1 + l2 - 0.01);
  const reached = knuckle.clone().addScaledVector(dir, dist);
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  // Bend toward "up" (away from the fretboard), tipped a little toward the palm.
  const pole = new THREE.Vector3(0, 0.15, 1);
  pole.addScaledVector(dir, -pole.dot(dir)).normalize();
  const pip = knuckle.clone().addScaledVector(dir, a).addScaledVector(pole, h);
  const end = reached.clone().addScaledVector(tipDir, -l3);
  return [knuckle.clone(), pip, reached, end];
}
