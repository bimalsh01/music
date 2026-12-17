// @vitest-environment jsdom
import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { buildGuitar, FINGERS, fingerJoints, type Guitar3DProps } from "@/components/studio/Guitar3D";

/** Build the whole scene with a stand-in renderer, so a mistake in the guitar code fails here, not on the page. */
describe("3D guitar scene", () => {
  it("builds, shows chords, capo and the next chord, and cleans up", () => {
    const ctx = new Proxy({}, { get: (_t, k) => (k === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
    globalThis.ResizeObserver = class {
      observe() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    globalThis.matchMedia = (() => ({ matches: false })) as unknown as typeof matchMedia;
    let renders = 0;
    let scene: THREE.Scene | null = null;
    class FakeRenderer {
      domElement = document.createElement("canvas");
      shadowMap = { enabled: false, type: 0 };
      setPixelRatio() {}
      setSize() {}
      render(s: THREE.Scene) {
        scene = s;
        renders++;
      }
      dispose() {}
      forceContextLoss() {}
    }
    class FakePmrem {
      fromScene() {
        return { texture: new THREE.Texture(), dispose() {} };
      }
      dispose() {}
    }
    const fake = { ...THREE, WebGLRenderer: FakeRenderer, PMREMGenerator: FakePmrem } as unknown as typeof THREE;
    class Room extends THREE.Scene {}
    // Frames run on demand, a second apart, so every animation settles.
    let clock = 0;
    const now = vi.spyOn(performance, "now").mockImplementation(() => clock);
    const queue: FrameRequestCallback[] = [];
    const raf = vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation((cb) => (queue.push(cb), queue.length));
    const flush = () => {
      for (let i = 0; i < 50 && queue.length; i++) {
        clock += 1000;
        queue.shift()!(clock);
      }
    };
    const host = document.createElement("div");
    const props: Guitar3DProps = { chord: 7, next: 0, showNext: false, capo: 0, close: false, playing: false, beats: [0, 0.5, 1, 1.5], songTime: () => 0.6, label: "", fallback: null };
    const api = buildGuitar(fake, Room as never, host, props);
    flush();
    expect(renders).toBeGreaterThan(0);
    const sprites = () => {
      let n = 0;
      scene!.traverse((o) => (o instanceof THREE.Sprite && o.visible ? n++ : 0));
      return n;
    };
    const named = (name: string) => {
      let n = 0;
      scene!.traverse((o) => (o.name === name && o.visible ? n++ : 0));
      return n;
    };
    const handParts = named("hand");
    // A whole hand: four fingers of 3 bones, 4 joints and a nail, plus palm, wrist and a 2-bone thumb.
    expect(handParts).toBe(4 * 8 + 2 + 2 + 3);
    // G: a glow under each of its 3 notes, and nothing written on the guitar.
    expect(sprites()).toBe(0);
    expect(named("press")).toBe(3);
    // F with a capo, while playing, with the next chord coming: the barre and 3 notes glow, faint rings show C.
    api.update({ ...props, chord: 5, capo: 2, playing: true, close: true, showNext: true });
    flush();
    expect(named("press")).toBe(4);
    expect(sprites()).toBe(3);
    // A rest: no marks, the hand stays, and the loop goes quiet once paused.
    api.update({ ...props, chord: -1 });
    flush();
    expect(queue.length).toBe(0);
    expect(sprites()).toBe(0);
    expect(named("press")).toBe(0);
    expect(named("hand")).toBe(handParts);
    api.dispose();
    raf.mockRestore();
    now.mockRestore();
  });
});

describe("finger bending", () => {
  it("lands the fingertip on the note with every bone at its own length, the middle joint arched up", () => {
    const spec = FINGERS[1];
    const knuckle = new THREE.Vector3(5, 3.6, 0.85);
    const tip = new THREE.Vector3(6, -1.2, 1.9);
    const dir = new THREE.Vector3(0, 0.45, 1).normalize();
    const [k, pip, dip, end] = fingerJoints(THREE, knuckle, tip, spec.len, dir);
    expect(end.distanceTo(tip)).toBeLessThan(1e-6);
    expect(k.distanceTo(pip)).toBeCloseTo(spec.len[0], 5);
    expect(pip.distanceTo(dip)).toBeCloseTo(spec.len[1], 5);
    expect(dip.distanceTo(end)).toBeCloseTo(spec.len[2], 5);
    expect(pip.z).toBeGreaterThan(dip.z);
    expect(pip.z).toBeGreaterThan(knuckle.z);
  });
  it("stretches toward a note that is out of reach instead of breaking", () => {
    const spec = FINGERS[3];
    const [k, pip, dip] = fingerJoints(THREE, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -30, 0), spec.len, new THREE.Vector3(0, 0, 1));
    expect(k.distanceTo(pip)).toBeCloseTo(spec.len[0], 5);
    expect(pip.distanceTo(dip)).toBeCloseTo(spec.len[1], 5);
  });
});
