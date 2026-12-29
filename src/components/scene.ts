/** The chrome 3D objects, drawn with three.js. Loaded only in the browser, after the page. */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Frame = { index: number; local: number };

export function createScene(canvas: HTMLCanvasElement, kind: "stage" | "drift" | "band") {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(3, 4, 5);
  scene.add(key);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.z = 10;

  const metal = (color: number, roughness: number) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 1 });
  const chrome = metal(0xe9ecf2, 0.16);
  const satin = metal(0xa9aeb9, 0.38);
  const graphite = metal(0x2a2d34, 0.34);

  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    return o;
  };
  const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r = 0.08) =>
    mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2)), m, x, y, z);
  const group = (...children: THREE.Object3D[]) => new THREE.Group().add(...children);

  function calendar() {
    const g = group(box(3, 2.8, 0.4, chrome, 0, 0, 0, 0.18), box(3.02, 0.65, 0.44, graphite, 0, 1.08, 0, 0.14));
    for (let row = 0; row < 3; row++)
      for (let col = 0; col < 4; col++) {
        const due = row === 1 && col === 2;
        g.add(box(0.46, 0.42, due ? 0.3 : 0.12, due ? satin : graphite, -0.99 + col * 0.66, 0.32 - row * 0.6, due ? 0.3 : 0.2));
      }
    for (const x of [-0.8, 0.8]) g.add(mesh(new THREE.TorusGeometry(0.24, 0.07, 16, 48), satin, x, 1.42, 0.12));
    return g;
  }
  function truck() {
    const g = group(
      box(2.3, 1.5, 1.4, chrome, -0.55, 0.25, 0, 0.14),
      box(1.05, 1.15, 1.34, satin, 1.2, 0.07, 0, 0.3),
      box(0.62, 0.45, 1.38, graphite, 1.36, 0.28, 0, 0.1),
      box(3.5, 0.18, 1.2, graphite, 0.1, -0.56, 0),
    );
    for (const x of [-1.15, -0.3, 1.25])
      for (const z of [-0.68, 0.68]) {
        const tyre = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.26, 40), graphite, x, -0.72, z);
        const hub = mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.29, 32), chrome, x, -0.72, z);
        tyre.rotation.x = hub.rotation.x = Math.PI / 2;
        g.add(tyre, hub);
      }
    return g;
  }
  function papers() {
    const sheet = (m: THREE.Material, x: number, z: number, turn: number) => {
      const s = group(box(2.2, 2.9, 0.12, m, 0, 0, 0, 0.1));
      s.position.set(x, 0, z);
      s.rotation.z = turn;
      return s;
    };
    const front = sheet(chrome, 0, 0.25, -0.04);
    [0.85, 0.45, 0.05, -0.35].forEach((y, i) =>
      front.add(box(i === 3 ? 0.9 : 1.6, 0.12, 0.06, graphite, i === 3 ? -0.35 : 0, y, 0.09, 0.03)),
    );
    front.add(mesh(new THREE.TorusGeometry(0.3, 0.09, 16, 48), satin, 0.5, -0.85, 0.12));
    return group(sheet(graphite, -0.35, -0.2, 0.2), sheet(satin, -0.15, 0, 0.09), front);
  }
  const letter = document.createElement("canvas");
  letter.width = letter.height = 256;
  const pen = letter.getContext("2d")!;
  pen.fillStyle = "#e9ecf2";
  pen.fillRect(0, 0, 256, 256);
  pen.fillStyle = "#23262d";
  pen.font = "bold 170px system-ui, sans-serif";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText("R", 128, 138);
  const stamp = new THREE.CanvasTexture(letter);
  stamp.colorSpace = THREE.SRGBColorSpace;
  function money() {
    const g = new THREE.Group();
    for (let i = 0; i < 6; i++)
      g.add(mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.22, 64), i % 2 ? satin : chrome, -0.9 + Math.sin(i * 2) * 0.07, -1.2 + i * 0.26, 0));
    const face = new THREE.MeshStandardMaterial({ map: stamp, metalness: 0.85, roughness: 0.28 });
    const coin = mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.2, 72), [chrome, face, face] as never, 0.65, 0.25, 0.5);
    coin.rotation.set(Math.PI / 2, Math.PI / 2, 0);
    g.add(coin);
    return g;
  }
  function tasks() {
    const g = new THREE.Group();
    [graphite, satin, chrome].forEach((m, i) => {
      const card = group(
        box(2.9, 0.8, 0.35, m, 0, 0, 0, 0.16),
        box(0.14, 0.3, 0.12, i === 0 ? chrome : graphite, -1.1, -0.04, 0.22, 0.05),
        box(1.5, 0.12, 0.08, i === 0 ? chrome : graphite, 0.1, 0, 0.2, 0.03),
      );
      const stroke = box(0.14, 0.5, 0.12, i === 0 ? chrome : graphite, -0.91, 0.04, 0.22, 0.05);
      stroke.rotation.z = -0.7;
      card.children[1].rotation.z = 0.7;
      card.add(stroke);
      card.position.set((i - 1) * 0.28, (i - 1) * 0.98, (i - 1) * 0.4);
      g.add(card);
    });
    return g;
  }

  const heroes = kind === "stage" ? [calendar(), truck(), papers(), money(), tasks()] : [];
  const stage = new THREE.Group();
  scene.add(stage);
  heroes.forEach((h) => {
    h.visible = false;
    stage.add(h);
  });

  // Small pieces that drift around, each set matching its tool: dates, wheels, papers, coins, ticks.
  const textures: THREE.Texture[] = [];
  const dateTile = (day: number) => {
    const art = document.createElement("canvas");
    art.width = art.height = 128;
    const ink = art.getContext("2d")!;
    ink.fillStyle = "#eef0f4";
    ink.fillRect(0, 0, 128, 128);
    ink.fillStyle = "#23262d";
    ink.fillRect(0, 0, 128, 32);
    ink.font = "bold 66px system-ui, sans-serif";
    ink.textAlign = "center";
    ink.textBaseline = "middle";
    ink.fillText(String(day), 64, 82);
    const map = new THREE.CanvasTexture(art);
    map.colorSpace = THREE.SRGBColorSpace;
    textures.push(map);
    const face = new THREE.MeshStandardMaterial({ map, metalness: 0.5, roughness: 0.35 });
    return group(box(0.52, 0.52, 0.12, chrome), mesh(new THREE.PlaneGeometry(0.46, 0.46), face, 0, 0, 0.062));
  };
  const wheel = () => {
    const hub = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.14, 24), chrome);
    hub.rotation.x = Math.PI / 2;
    const g = group(mesh(new THREE.TorusGeometry(0.22, 0.09, 16, 36), graphite), hub);
    for (let spoke = 0; spoke < 3; spoke++) {
      const bar = box(0.34, 0.05, 0.05, satin, 0, 0, 0.02, 0.02);
      bar.rotation.z = (spoke * Math.PI) / 3;
      g.add(bar);
    }
    return g;
  };
  const sheet = () => {
    const g = group(box(0.46, 0.6, 0.05, chrome, 0, 0, 0, 0.03));
    [0.16, 0.05, -0.06, -0.17].forEach((y, line) =>
      g.add(box(line === 3 ? 0.18 : 0.32, 0.038, 0.02, graphite, line === 3 ? -0.07 : 0, y, 0.035, 0.008)),
    );
    return g;
  };
  const coin = () => {
    const face = new THREE.MeshStandardMaterial({ map: stamp, metalness: 0.85, roughness: 0.28 });
    const disc = mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.08, 40), [chrome, face, face] as never);
    disc.rotation.set(Math.PI / 2, Math.PI / 2, 0);
    return group(disc);
  };
  const tick = () => {
    const disc = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 36), chrome);
    disc.rotation.x = Math.PI / 2;
    const short = box(0.07, 0.17, 0.05, graphite, -0.07, -0.03, 0.07, 0.02);
    short.rotation.z = 0.75;
    const long = box(0.07, 0.3, 0.05, graphite, 0.05, 0.02, 0.07, 0.02);
    long.rotation.z = -0.7;
    return group(disc, short, long);
  };
  const dates = [1, 7, 15, 25, 31, 4].map(dateTile);
  const kinds = [(i: number) => dates[i % dates.length], wheel(), sheet(), coin(), tick()].map((proto) =>
    typeof proto === "function" ? proto : () => proto,
  );
  const count = kind === "stage" ? 18 : 12;
  // The front page and the top of the Overview mix all five; the stage shows one set at a time.
  const sets = (kind === "stage" ? [0, 1, 2, 3, 4] : [-1]).map((set) =>
    Array.from({ length: count }, (_, i) => {
      const piece = kinds[set < 0 ? i % 5 : set](i).clone();
      piece.visible = set <= 0;
      scene.add(piece);
      return piece;
    }),
  );

  let width = 1;
  let height = 1;
  let shown = -1;
  let since = 0;

  return {
    resize() {
      width = canvas.clientWidth || 1;
      height = canvas.clientHeight || 1;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    },
    /** `time` is in seconds; `still` draws the finished pose with nothing drifting. */
    draw(time: number, frame: Frame, pointer: { x: number; y: number }, still: boolean) {
      const halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
      const halfW = halfH * camera.aspect;
      if (kind === "stage") {
        if (frame.index !== shown) {
          if (heroes[shown]) heroes[shown].visible = false;
          shown = frame.index;
          heroes[shown].visible = true;
          sets.forEach((set, index) => set.forEach((piece) => (piece.visible = index === shown)));
          since = time;
        }
        const t = still ? 1 : Math.min(1, (time - since) / 0.7);
        const ease = 1 - (1 - t) ** 3;
        const wide = camera.aspect > 1;
        stage.scale.setScalar(Math.min(0.82, halfW / 2.9) * (0.6 + 0.4 * ease));
        stage.position.set(wide ? halfW * 0.12 : 0, (wide ? -0.25 : 0.1) + (still ? 0 : Math.sin(time * 0.9) * 0.12), 0);
        stage.rotation.y = -0.55 + frame.local * 0.9 - (1 - ease) * 2.2 + pointer.x * 0.5;
        stage.rotation.x = 0.12 + pointer.y * 0.25;
      }
      (sets[kind === "stage" ? shown : 0] ?? []).forEach((bit, i) => {
        // A gentle sway, so numbers and ticks stay readable.
        const sway = () =>
          bit.rotation.set(Math.sin(i + (still ? 0 : time * 0.5)) * 0.3, Math.sin(i * 2 + (still ? 0 : time * 0.6)) * 0.55, Math.sin(i * 3) * 0.3);
        if (kind === "band") {
          // Wide screens: a loose stream in the gap between the heading and the countdown.
          // Narrow screens: small pieces down the right-hand edge, clear of the words.
          const along = (i + 0.5) / count;
          const wide = camera.aspect > 2.6;
          bit.scale.setScalar((1.5 + ((i * 7) % 5) * 0.4) * (wide ? 1 : 0.45));
          bit.position.set(
            halfW * (wide ? -0.3 + along * 0.52 : 0.72 + ((i * 3) % 5) * 0.06) + pointer.x * (i % 4) * 0.15,
            halfH * (wide ? Math.sin(i * 2.1) * 0.75 : 0.9 - along * 1.1) +
              (still ? 0 : Math.sin(time * 0.8 + i) * halfH * 0.07) - pointer.y * 0.1,
            ((i * 13) % 5) - 3,
          );
          sway();
          return;
        }
        const angle = i * 2.399;
        // Behind the headline the pieces keep to the edges, away from the words.
        const reach = kind === "drift" ? 1.12 + ((i * 37) % 20) / 100 : 0.68 + ((i * 37) % 34) / 100;
        bit.scale.setScalar(Math.min(1, halfW / 4.5) * (kind === "drift" ? 0.8 : 1));
        const bob = still ? 0 : Math.sin(time * 0.7 + i) * 0.18;
        bit.position.set(
          Math.cos(angle) * halfW * reach + pointer.x * (i % 4) * 0.12,
          Math.sin(angle) * halfH * reach + bob - pointer.y * (i % 4) * 0.12,
          ((i * 13) % 7) - 4,
        );
        sway();
      });
      renderer.render(scene, camera);
    },
    dispose() {
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      for (const m of [chrome, satin, graphite]) m.dispose();
      stamp.dispose();
      textures.forEach((t) => t.dispose());
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
