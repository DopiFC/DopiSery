import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, SlidersHorizontal, X } from 'lucide-react';
import {
  SPRING_FX_OPTIONS,
  SpringFxLevel,
  useSpringBlossom,
} from './SpringBlossomContext';

type ParticleKind = 'mai-flower' | 'dao-flower' | 'mai-petal' | 'dao-petal' | 'spring-leaf';

interface SpringParticle {
  kind: ParticleKind;
  x: number;
  y: number;
  size: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  swayPhase: number;
  swayAmp: number;
  swaySpeed: number;
  flutterPhase: number;
  flutterSpeed: number;
  opacity: number;
}

function getParticleCount(level: SpringFxLevel, isMobile: boolean): number {
  switch (level) {
    case 'off':
      return 0;
    case 'low':
      return isMobile ? 9 : 15;
    case 'medium':
      return isMobile ? 18 : 32;
    case 'high':
      return isMobile ? 34 : 64;
  }
}

function pickKind(): ParticleKind {
  const r = Math.random();
  if (r < 0.22) return 'mai-flower';
  if (r < 0.44) return 'dao-flower';
  if (r < 0.64) return 'mai-petal';
  if (r < 0.84) return 'dao-petal';
  return 'spring-leaf';
}

function createParticle(width: number, height: number, spawnAbove: boolean): SpringParticle {
  const kind = pickKind();
  const isFlower = kind === 'mai-flower' || kind === 'dao-flower';
  const size = isFlower
    ? 8 + Math.random() * 6
    : kind === 'spring-leaf'
    ? 8 + Math.random() * 5.5
    : 5.5 + Math.random() * 4.5;

  return {
    kind,
    x: Math.random() * width,
    y: spawnAbove ? -20 - Math.random() * Math.max(height * 0.35, 160) : Math.random() * height,
    size,
    vx: -0.25 + Math.random() * 0.55,
    vy: 0.55 + Math.random() * 0.95,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.025,
    swayPhase: Math.random() * Math.PI * 2,
    swayAmp: 0.35 + Math.random() * 0.75,
    swaySpeed: 0.012 + Math.random() * 0.016,
    flutterPhase: Math.random() * Math.PI * 2,
    flutterSpeed: 0.025 + Math.random() * 0.03,
    opacity: 0.62 + Math.random() * 0.32,
  };
}

function drawFivePetalFlower(
  ctx: CanvasRenderingContext2D,
  r: number,
  petalFill: string,
  petalStroke: string,
  centerFill: string
) {
  ctx.fillStyle = petalFill;
  ctx.strokeStyle = petalStroke;
  ctx.lineWidth = 0.6;
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.55, r * 0.34, r * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = centerFill;
  ctx.fill();
}

function drawPetal(
  ctx: CanvasRenderingContext2D,
  r: number,
  fill: string,
  stroke: string
) {
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.bezierCurveTo(r * 0.75, -r * 0.45, r * 0.65, r * 0.55, 0, r);
  ctx.bezierCurveTo(-r * 0.65, r * 0.55, -r * 0.75, -r * 0.45, 0, -r);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 0.5;
  ctx.stroke();
}

function drawSpringLeaf(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * 0.65, -r * 0.15, 0, r);
  ctx.quadraticCurveTo(-r * 0.65, -r * 0.15, 0, -r);
  ctx.closePath();
  ctx.fillStyle = '#4ADE80';
  ctx.fill();
  ctx.strokeStyle = '#16A34A';
  ctx.lineWidth = 0.6;
  ctx.stroke();

  // Central leaf vein
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.75);
  ctx.lineTo(0, r * 0.78);
  ctx.strokeStyle = 'rgba(22, 101, 52, 0.55)';
  ctx.lineWidth = 0.65;
  ctx.stroke();
}

function drawParticle(ctx: CanvasRenderingContext2D, p: SpringParticle) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  const flutterScale = 0.65 + 0.35 * Math.cos(p.flutterPhase);
  ctx.scale(1, flutterScale);
  ctx.globalAlpha = p.opacity;

  switch (p.kind) {
    case 'mai-flower':
      drawFivePetalFlower(ctx, p.size, '#FDE047', '#EAB308', '#EA580C');
      break;
    case 'dao-flower':
      drawFivePetalFlower(ctx, p.size, '#F9A8D4', '#EC4899', '#F59E0B');
      break;
    case 'mai-petal':
      drawPetal(ctx, p.size, '#FACC15', '#CA8A04');
      break;
    case 'dao-petal':
      drawPetal(ctx, p.size, '#FBCFE8', '#F472B6');
      break;
    case 'spring-leaf':
      drawSpringLeaf(ctx, p.size);
      break;
  }

  ctx.restore();
}

interface SpringBlossomOverlayProps {
  showCornerBranches?: boolean;
}

export const SpringBlossomOverlay: React.FC<SpringBlossomOverlayProps> = ({
  showCornerBranches = true,
}) => {
  const { level, setLevel } = useSpringBlossom();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isControlOpen, setIsControlOpen] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (level === 'off') {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let particles: SpringParticle[] = [];

    const setupCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = getParticleCount(level, width < 640);
      if (particles.length < targetCount) {
        while (particles.length < targetCount) {
          particles.push(createParticle(width, height, false));
        }
      } else if (particles.length > targetCount) {
        particles = particles.slice(0, targetCount);
      }
    };

    setupCanvas();

    const animate = () => {
      if (!document.hidden) {
        ctx.clearRect(0, 0, width, height);
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.swayPhase += p.swaySpeed;
          p.flutterPhase += p.flutterSpeed;
          p.x += p.vx + Math.sin(p.swayPhase) * p.swayAmp;
          p.y += p.vy;
          p.angle += p.spin;

          if (p.y > height + 28 || p.x < -40 || p.x > width + 40) {
            particles[i] = createParticle(width, height, true);
          }
          drawParticle(ctx, particles[i]);
        }
      }
      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);
    window.addEventListener('resize', setupCanvas);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', setupCanvas);
      ctx.clearRect(0, 0, width, height);
    };
  }, [level]);

  const activeOption = SPRING_FX_OPTIONS.find((opt) => opt.id === level) || SPRING_FX_OPTIONS[2];

  return (
    <>
      {/* Subtle Golden Mai (Left) & Pink Đào (Right) Corner Branch Garlands on wide screens */}
      {showCornerBranches && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-16 left-0 right-0 z-20 hidden 2xl:flex items-start justify-between overflow-hidden select-none"
        >
          {/* Left Corner: Cành Mai Vàng */}
          <svg
            viewBox="0 0 220 190"
            fill="none"
            className="w-44 h-auto opacity-85 dark:opacity-75 drop-shadow-sm"
          >
            <path
              d="M-8 10 C 38 18, 86 42, 134 78 C 154 93, 174 102, 194 104"
              stroke="#6B3710"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M42 26 C 68 58, 72 92, 62 128"
              stroke="#7C4115"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path
              d="M96 52 C 122 36, 150 28, 178 30"
              stroke="#7C4115"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            {/* Spring Leaves */}
            <ellipse cx="148" cy="36" rx="11" ry="4.5" transform="rotate(-24 148 36)" fill="#4ADE80" stroke="#16A34A" strokeWidth="1" />
            <ellipse cx="76" cy="96" rx="10" ry="4.2" transform="rotate(32 76 96)" fill="#4ADE80" stroke="#16A34A" strokeWidth="1" />
            <ellipse cx="176" cy="94" rx="10" ry="4" transform="rotate(-12 176 94)" fill="#22C55E" stroke="#15803D" strokeWidth="1" />
            {/* Hoa Mai Blossoms */}
            {[
              { cx: 52, cy: 38, s: 1.05 },
              { cx: 118, cy: 62, s: 1.15 },
              { cx: 174, cy: 30, s: 0.9 },
              { cx: 64, cy: 122, s: 0.95 },
              { cx: 158, cy: 96, s: 1.0 },
              { cx: 192, cy: 104, s: 0.8 },
            ].map((b, idx) => (
              <g key={idx} transform={`translate(${b.cx} ${b.cy}) scale(${b.s})`}>
                {[0, 72, 144, 216, 288].map((deg) => (
                  <ellipse
                    key={deg}
                    cx="0"
                    cy="-7.5"
                    rx="4.8"
                    ry="6.2"
                    transform={`rotate(${deg})`}
                    fill="#FDE047"
                    stroke="#EAB308"
                    strokeWidth="0.9"
                  />
                ))}
                <circle cx="0" cy="0" r="3.4" fill="#EA580C" />
                <circle cx="0" cy="0" r="1.4" fill="#FEF08A" />
              </g>
            ))}
          </svg>

          {/* Right Corner: Cành Hoa Đào Hồng */}
          <svg
            viewBox="0 0 220 190"
            fill="none"
            className="w-44 h-auto opacity-85 dark:opacity-75 drop-shadow-sm"
          >
            <path
              d="M228 10 C 182 18, 134 42, 86 78 C 66 93, 46 102, 26 104"
              stroke="#5E2A3A"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M178 26 C 152 58, 148 92, 158 128"
              stroke="#6D3244"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path
              d="M124 52 C 98 36, 70 28, 42 30"
              stroke="#6D3244"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            {/* Spring Leaves */}
            <ellipse cx="72" cy="36" rx="11" ry="4.5" transform="rotate(24 72 36)" fill="#4ADE80" stroke="#16A34A" strokeWidth="1" />
            <ellipse cx="144" cy="96" rx="10" ry="4.2" transform="rotate(-32 144 96)" fill="#4ADE80" stroke="#16A34A" strokeWidth="1" />
            <ellipse cx="44" cy="94" rx="10" ry="4" transform="rotate(12 44 94)" fill="#22C55E" stroke="#15803D" strokeWidth="1" />
            {/* Hoa Đào Blossoms */}
            {[
              { cx: 168, cy: 38, s: 1.05 },
              { cx: 102, cy: 62, s: 1.15 },
              { cx: 46, cy: 30, s: 0.9 },
              { cx: 156, cy: 122, s: 0.95 },
              { cx: 62, cy: 96, s: 1.0 },
              { cx: 28, cy: 104, s: 0.8 },
            ].map((b, idx) => (
              <g key={idx} transform={`translate(${b.cx} ${b.cy}) scale(${b.s})`}>
                {[0, 72, 144, 216, 288].map((deg) => (
                  <ellipse
                    key={deg}
                    cx="0"
                    cy="-7.5"
                    rx="4.8"
                    ry="6.2"
                    transform={`rotate(${deg})`}
                    fill="#FBCFE8"
                    stroke="#EC4899"
                    strokeWidth="0.9"
                  />
                ))}
                <circle cx="0" cy="0" r="3.4" fill="#DB2777" />
                <circle cx="0" cy="0" r="1.4" fill="#FDE047" />
              </g>
            ))}
          </svg>
        </div>
      )}

      {/* Full-Viewport Non-Blocking Falling Spring Blossoms & Leaves Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-spring-fx-level={level}
        className="fixed inset-0 pointer-events-none z-30"
      />

      {/* Compact Floating Spring FX Density Control (Accessible from every page) */}
      <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2">
        {isControlOpen && (
          <div
            role="region"
            aria-label="Điều chỉnh hiệu ứng hoa lá xuân rơi"
            className="w-64 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-rose-200/90 dark:border-rose-900/70 shadow-xl p-3.5 space-y-2.5 animate-fade-in"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#991B1B] dark:text-amber-300">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Hiệu ứng hoa lá xuân</span>
              </div>
              <button
                type="button"
                onClick={() => setIsControlOpen(false)}
                aria-label="Thu gọn bảng điều chỉnh hoa rơi"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-rose-50/90 dark:bg-slate-800 border border-rose-100 dark:border-slate-700">
              {SPRING_FX_OPTIONS.map((opt) => {
                const isActive = level === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLevel(opt.id)}
                    aria-pressed={isActive}
                    className={`py-1.5 px-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                      isActive
                        ? 'bg-gradient-to-r from-[#B91C1C] to-[#DC2626] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-[#991B1B] dark:hover:text-amber-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
              {activeOption.description}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsControlOpen((prev) => !prev)}
          aria-expanded={isControlOpen}
          aria-label="Điều chỉnh hiệu ứng hoa lá xuân rơi"
          title="Chỉnh lượng hoa mai, hoa đào và lá xuân rơi"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/95 dark:bg-slate-900/95 hover:bg-rose-50 dark:hover:bg-slate-800 border border-rose-200/90 dark:border-rose-800/70 shadow-lg shadow-rose-950/10 text-xs font-bold text-[#991B1B] dark:text-amber-300 transition cursor-pointer"
        >
          <span
            aria-hidden="true"
            className={`w-2.5 h-2.5 rounded-full ${
              level === 'off'
                ? 'bg-slate-300 dark:bg-slate-600'
                : 'bg-gradient-to-r from-amber-400 to-rose-500'
            }`}
          />
          <span>Hoa xuân: {activeOption.label}</span>
          <SlidersHorizontal className="w-3.5 h-3.5 opacity-75" />
        </button>
      </div>
    </>
  );
};
