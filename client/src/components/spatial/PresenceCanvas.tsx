import { useEffect, useRef } from 'react';

interface PresenceCanvasProps {
  onlineCount: number;
  connected: boolean;
}

interface Orb {
  angle: number;
  radius: number;
  speed: number;
  size: number;
}

export function PresenceCanvas({ onlineCount, connected }: PresenceCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = 248;
    const height = 74;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const orbCount = Math.min(Math.max(onlineCount, 1), 18);
    const orbs: Orb[] = Array.from({ length: orbCount }, (_, idx) => ({
      angle: (idx / orbCount) * Math.PI * 2,
      radius: 14 + (idx % 3) * 8,
      speed: 0.45 + (idx % 4) * 0.18,
      size: idx === 0 ? 4.5 : 3,
    }));

    let rafId = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      const cx = 42;
      const cy = height / 2;

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = 1;
      [14, 22, 30].forEach((r) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      });

      orbs.forEach((orb, idx) => {
        if (!prefersReducedMotion && connected) {
          orb.angle += orb.speed * dt;
        }
        const x = cx + Math.cos(orb.angle) * orb.radius;
        const y = cy + Math.sin(orb.angle) * orb.radius;

        ctx.fillStyle = idx === 0 ? '#3b82f6' : connected ? '#10b981' : '#64748b';
        ctx.beginPath();
        ctx.arc(x, y, orb.size, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 12px Inter, system-ui, sans-serif';
      ctx.fillText(connected ? 'LIVE RADAR' : 'RECONNECTING', 86, 32);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 11px JetBrains Mono, monospace';
      ctx.fillText(`${onlineCount} active node${onlineCount === 1 ? '' : 's'}`, 86, 50);

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [onlineCount, connected]);

  return <canvas ref={canvasRef} className="presence-canvas" aria-label="Live user presence indicator" />;
}