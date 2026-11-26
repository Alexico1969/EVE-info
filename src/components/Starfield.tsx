import { useEffect, useRef } from 'react';

/** Static starfield drawn once per resize. Seeded so stars don't jump around. */
export function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      let seed = 1337;
      const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

      const count = Math.round((w * h) / 5200);
      for (let i = 0; i < count; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const big = rand() > 0.97;
        const r = big ? 1 + rand() * 0.8 : 0.3 + rand() * 0.7;
        const alpha = big ? 0.7 + rand() * 0.3 : 0.15 + rand() * 0.45;
        const tint = rand();
        const color = tint > 0.85 ? '170, 200, 255' : tint < 0.08 ? '255, 220, 180' : '230, 236, 245';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${color}, ${alpha})`;
        ctx.fill();
      }
    };

    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, []);

  return <canvas ref={ref} className="starfield" aria-hidden="true" />;
}
