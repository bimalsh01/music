// @vitest-environment jsdom
import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { buildGuitar, type Guitar3DProps } from "@/components/studio/Guitar3D";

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
    const capsules = () => {
      let n = 0;
      scene!.traverse((o) => (o instanceof THREE.Mesh && o.geometry instanceof THREE.CapsuleGeometry ? n++ : 0));
      return n;
    };
    // G: 3 finger dots + 3 open-string rings, and a finger (2 joints) on each dot plus the strumming thumb.
    expect(sprites()).toBe(6);
    expect(capsules()).toBe(3 * 2 + 1);
    // F with a capo, while playing, with the next chord coming: barre "1" + 3 dots + ghosts of C.
    api.update({ ...props, chord: 5, capo: 2, playing: true, close: true, showNext: true });
    flush();
    expect(sprites()).toBe(4 + 3);
    // F: the barre, the index finger across it, 3 fingers and the thumb.
    expect(capsules()).toBe(1 + 1 + 3 * 2 + 1);
    api.update({ ...props, chord: -1 });
    flush();
    expect(queue.length).toBe(0);
    expect(sprites()).toBe(0);
    expect(capsules()).toBe(1);
    api.dispose();
    raf.mockRestore();
    now.mockRestore();
  });
});
