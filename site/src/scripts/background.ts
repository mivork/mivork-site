/** 背景の流星群。ロゴの青とオレンジの隕石が何本も同時に流れる。 */

interface Options {
  reducedMotion: boolean;
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

const COLORS = ['#b85b22', '#174f86'] as const;

export const startBackgroundScene = (canvas: HTMLCanvasElement, _options: Options): void => {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  const resize = (): void => {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  const meteors: Meteor[] = [];
  const spawn = (): void => {
    const speed = 7 + Math.random() * 6;
    const angle = Math.PI * (0.72 + Math.random() * 0.08);
    meteors.push({
      x: width * (0.25 + Math.random() * 0.85),
      y: -40 + Math.random() * height * 0.35,
      vx: Math.cos(angle) * speed,
      vy: Math.abs(Math.sin(angle)) * speed,
      length: 90 + Math.random() * 130,
      color: COLORS[Math.floor(Math.random() * COLORS.length)] ?? COLORS[0],
      alpha: 0.45 + Math.random() * 0.5,
      life: 0,
      maxLife: 70 + Math.random() * 50,
    });
  };

  for (let i = 0; i < 14; i += 1) {
    spawn();
    const meteor = meteors[i];
    if (meteor) {
      meteor.x += meteor.vx * Math.random() * 45;
      meteor.y += meteor.vy * Math.random() * 45;
      meteor.life = Math.random() * 30;
    }
  }

  let frame = 0;
  const tick = (): void => {
    frame += 1;
    ctx.clearRect(0, 0, width, height);
    if (frame % 9 === 0) {
      const count = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i += 1) spawn();
    }
    for (let i = meteors.length - 1; i >= 0; i -= 1) {
      const meteor = meteors[i];
      if (!meteor) continue;
      meteor.life += 1;
      meteor.x += meteor.vx;
      meteor.y += meteor.vy;
      const fade = Math.sin(Math.min(meteor.life / meteor.maxLife, 1) * Math.PI);
      const norm = Math.hypot(meteor.vx, meteor.vy);
      const tailX = meteor.x - (meteor.vx / norm) * meteor.length;
      const tailY = meteor.y - (meteor.vy / norm) * meteor.length;
      const gradient = ctx.createLinearGradient(tailX, tailY, meteor.x, meteor.y);
      gradient.addColorStop(0, 'transparent');
      gradient.addColorStop(1, meteor.color);
      ctx.globalAlpha = meteor.alpha * fade;
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(meteor.x, meteor.y);
      ctx.stroke();
      if (meteor.life > meteor.maxLife || meteor.x < -260 || meteor.y > height + 260) meteors.splice(i, 1);
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
