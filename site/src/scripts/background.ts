import {
  BufferAttribute,
  BufferGeometry,
  Color,
  LineBasicMaterial,
  LineSegments,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  WebGLRenderer,
} from 'three';

/**
 * 背景の Three.js シーン。点と線でつながったネットワークを描き、
 * インフラとつながりを表す。グラデーションは使わず、ロゴの青とオレンジの単色で描く。
 */

const POINT_COUNT_DESKTOP = 140;
const POINT_COUNT_MOBILE = 70;
const CONNECT_DISTANCE = 1.35;
const FIELD_SIZE = { x: 9, y: 6, z: 4 };
const ROTATION_SPEED = 0.00012;
const MAX_PIXEL_RATIO = 1.5;

interface Palette {
  blue: string;
  orange: string;
  line: string;
}

const PALETTE_LIGHT: Palette = { blue: '#1156a4', orange: '#fd812b', line: '#1156a4' };
const PALETTE_DARK: Palette = { blue: '#7aaaf0', orange: '#fda05e', line: '#7aaaf0' };

interface Options {
  reducedMotion: boolean;
}

/** 決まった種から乱数を作る（毎回同じ形になり、見た目が安定する） */
const seededRandom = (seed: number): (() => number) => {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
};

const createNetwork = (count: number) => {
  const random = seededRandom(20261115);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const isOrange: boolean[] = [];
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (random() - 0.5) * FIELD_SIZE.x;
    positions[i * 3 + 1] = (random() - 0.5) * FIELD_SIZE.y;
    positions[i * 3 + 2] = (random() - 0.5) * FIELD_SIZE.z;
    // 8点に1点をオレンジにして、ロゴの「上向き矢印」のアクセントを表す
    isOrange.push(random() < 0.125);
  }

  const linePositions: number[] = [];
  for (let a = 0; a < count; a += 1) {
    for (let b = a + 1; b < count; b += 1) {
      const dx = (positions[a * 3] ?? 0) - (positions[b * 3] ?? 0);
      const dy = (positions[a * 3 + 1] ?? 0) - (positions[b * 3 + 1] ?? 0);
      const dz = (positions[a * 3 + 2] ?? 0) - (positions[b * 3 + 2] ?? 0);
      if (Math.hypot(dx, dy, dz) < CONNECT_DISTANCE) {
        linePositions.push(
          positions[a * 3] ?? 0, positions[a * 3 + 1] ?? 0, positions[a * 3 + 2] ?? 0,
          positions[b * 3] ?? 0, positions[b * 3 + 1] ?? 0, positions[b * 3 + 2] ?? 0,
        );
      }
    }
  }
  return { positions, colors, isOrange, linePositions: new Float32Array(linePositions) };
};

export const startBackgroundScene = (canvas: HTMLCanvasElement, { reducedMotion }: Options): void => {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
    // WebGL が使えない環境では背景なしで表示する
    canvas.remove();
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));

  const scene = new Scene();
  const camera = new PerspectiveCamera(55, 1, 0.1, 50);
  camera.position.z = 7;

  const isSmall = window.matchMedia('(max-width: 40rem)').matches;
  const network = createNetwork(isSmall ? POINT_COUNT_MOBILE : POINT_COUNT_DESKTOP);

  const pointGeometry = new BufferGeometry();
  pointGeometry.setAttribute('position', new BufferAttribute(network.positions, 3));
  pointGeometry.setAttribute('color', new BufferAttribute(network.colors, 3));
  const pointMaterial = new PointsMaterial({ size: 0.06, vertexColors: true, transparent: true, opacity: 0.9 });
  const points = new Points(pointGeometry, pointMaterial);

  const lineGeometry = new BufferGeometry();
  lineGeometry.setAttribute('position', new BufferAttribute(network.linePositions, 3));
  const lineMaterial = new LineBasicMaterial({ transparent: true, opacity: 0.18 });
  const lines = new LineSegments(lineGeometry, lineMaterial);

  scene.add(points, lines);

  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const applyPalette = (): void => {
    const palette = darkQuery.matches ? PALETTE_DARK : PALETTE_LIGHT;
    const blue = new Color(palette.blue);
    const orange = new Color(palette.orange);
    network.isOrange.forEach((orangePoint, i) => {
      const color = orangePoint ? orange : blue;
      network.colors[i * 3] = color.r;
      network.colors[i * 3 + 1] = color.g;
      network.colors[i * 3 + 2] = color.b;
    });
    pointGeometry.getAttribute('color').needsUpdate = true;
    lineMaterial.color = new Color(palette.line);
  };
  applyPalette();

  const resize = (): void => {
    const { innerWidth: width, innerHeight: height } = window;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  resize();

  // マウスの位置に合わせて少しだけ傾ける（PC のみ）
  const pointer = { x: 0, y: 0 };
  window.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    pointer.x = event.clientX / window.innerWidth - 0.5;
    pointer.y = event.clientY / window.innerHeight - 0.5;
  });

  const render = (): void => renderer.render(scene, camera);

  if (reducedMotion) {
    // 動きを減らす設定のときは、止まった1枚だけを描く
    render();
    window.addEventListener('resize', () => {
      resize();
      render();
    });
    darkQuery.addEventListener('change', () => {
      applyPalette();
      render();
    });
    return;
  }

  let frame = 0;
  let last = performance.now();
  const tick = (now: number): void => {
    const delta = now - last;
    last = now;
    const group = [points, lines];
    for (const object of group) {
      object.rotation.y += ROTATION_SPEED * delta;
      object.rotation.x += (pointer.y * 0.3 - object.rotation.x) * 0.02;
      object.rotation.z += (pointer.x * 0.1 - object.rotation.z) * 0.02;
    }
    render();
    frame = requestAnimationFrame(tick);
  };

  const start = (): void => {
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  const stop = (): void => cancelAnimationFrame(frame);

  // 別のタブを見ているあいだは描画を止め、電池と CPU を節約する
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  window.addEventListener('resize', resize);
  darkQuery.addEventListener('change', applyPalette);
  start();
};
