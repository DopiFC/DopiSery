import React, { useEffect, useState } from 'react';
import { Sparkles, Calendar } from 'lucide-react';
import {
  SPRING_FX_OPTIONS,
  useSpringBlossom,
} from './SpringBlossomContext';

// Mùng 1 Tết Nguyên Đán Đinh Mùi 2027 (Thứ Bảy, 06/02/2027 00:00:00 giờ Việt Nam UTC+7)
const LUNAR_TET_2027_MS = new Date('2027-02-06T00:00:00+07:00').getTime();

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isArrived: boolean;
}

function computeCountdown(): CountdownParts {
  const diff = LUNAR_TET_2027_MS - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isArrived: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, isArrived: false };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export const Tet2027Banner: React.FC = () => {
  const [countdown, setCountdown] = useState<CountdownParts>(() => computeCountdown());
  const { level, setLevel } = useSpringBlossom();

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(computeCountdown());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section
      aria-label="Đếm ngược Tết Âm Lịch Đinh Mùi 2027"
      className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#6B0F1A] via-[#991B1B] to-[#7F1D1D] text-white border border-amber-400/40 shadow-[0_18px_45px_-16px_rgba(127,29,29,0.45)] px-4 pt-12 pb-6 sm:px-8 sm:py-7"
    >
      {/* Subtle golden glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[480px] h-48 rounded-full bg-amber-400/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[28px] ring-1 ring-inset ring-amber-300/25"
      />

      {/* Left Decoration: Cành Mai Vàng (Golden Apricot Blossom Branch) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 260 220"
        fill="none"
        className="pointer-events-none select-none absolute -top-1 -left-2 w-28 sm:w-48 lg:w-60 h-auto opacity-85 sm:opacity-95"
      >
        {/* Main dark wood branch */}
        <path
          d="M-10 18 C 46 28, 96 54, 152 94 C 178 112, 204 120, 232 118"
          stroke="#4E250B"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <path
          d="M44 34 C 72 72, 74 114, 58 158"
          stroke="#5C2D0C"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M108 62 C 140 42, 174 34, 210 38"
          stroke="#5C2D0C"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M148 92 C 154 126, 144 152, 126 174"
          stroke="#5C2D0C"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Fresh Spring Leaves */}
        <ellipse cx="176" cy="46" rx="12" ry="5" transform="rotate(-22 176 46)" fill="#4ADE80" stroke="#15803D" strokeWidth="1" />
        <ellipse cx="78" cy="110" rx="11" ry="4.5" transform="rotate(34 78 110)" fill="#4ADE80" stroke="#15803D" strokeWidth="1" />
        <ellipse cx="196" cy="108" rx="11" ry="4.5" transform="rotate(-14 196 108)" fill="#22C55E" stroke="#166534" strokeWidth="1" />
        <ellipse cx="136" cy="150" rx="10" ry="4" transform="rotate(42 136 150)" fill="#4ADE80" stroke="#15803D" strokeWidth="1" />
        {/* Dainty Hanging Gold-Red Lantern */}
        <line x1="94" y1="62" x2="94" y2="86" stroke="#FCD34D" strokeWidth="1.5" />
        <rect x="88" y="85" width="12" height="3.5" rx="1.5" fill="#F59E0B" />
        <ellipse cx="94" cy="100" rx="10" ry="12" fill="#EF4444" stroke="#FCD34D" strokeWidth="1.4" />
        <path d="M94 88 V112 M88 90 C90 98, 90 102, 88 110 M100 90 C98 98, 98 102, 100 110" stroke="#FCD34D" strokeWidth="0.9" opacity="0.8" />
        <rect x="89" y="111" width="10" height="3" rx="1" fill="#F59E0B" />
        <line x1="94" y1="114" x2="94" y2="124" stroke="#FCD34D" strokeWidth="1.6" />
        {/* Golden Mai Blossoms */}
        {[
          { cx: 52, cy: 42, s: 1.15 },
          { cx: 124, cy: 70, s: 1.2 },
          { cx: 204, cy: 38, s: 0.95 },
          { cx: 60, cy: 150, s: 1.05 },
          { cx: 170, cy: 108, s: 1.1 },
          { cx: 228, cy: 118, s: 0.85 },
          { cx: 128, cy: 172, s: 0.9 },
          { cx: 162, cy: 42, s: 0.8 },
        ].map((b, idx) => (
          <g key={idx} transform={`translate(${b.cx} ${b.cy}) scale(${b.s})`}>
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-8"
                rx="5"
                ry="6.6"
                transform={`rotate(${deg})`}
                fill="#FDE047"
                stroke="#F59E0B"
                strokeWidth="0.9"
              />
            ))}
            <circle cx="0" cy="0" r="3.6" fill="#EA580C" />
            <circle cx="0" cy="0" r="1.5" fill="#FEF9C3" />
          </g>
        ))}
      </svg>

      {/* Right Decoration: Cành Bông Đào Hồng (Pink Peach Blossom Branch) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 260 220"
        fill="none"
        className="pointer-events-none select-none absolute -top-1 -right-2 w-28 sm:w-48 lg:w-60 h-auto opacity-85 sm:opacity-95"
      >
        <path
          d="M270 18 C 214 28, 164 54, 108 94 C 82 112, 56 120, 28 118"
          stroke="#4A1D2B"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <path
          d="M216 34 C 188 72, 186 114, 202 158"
          stroke="#592434"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M152 62 C 120 42, 86 34, 50 38"
          stroke="#592434"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M112 92 C 106 126, 116 152, 134 174"
          stroke="#592434"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Spring Leaves */}
        <ellipse cx="84" cy="46" rx="12" ry="5" transform="rotate(22 84 46)" fill="#4ADE80" stroke="#15803D" strokeWidth="1" />
        <ellipse cx="182" cy="110" rx="11" ry="4.5" transform="rotate(-34 182 110)" fill="#4ADE80" stroke="#15803D" strokeWidth="1" />
        <ellipse cx="64" cy="108" rx="11" ry="4.5" transform="rotate(14 64 108)" fill="#22C55E" stroke="#166534" strokeWidth="1" />
        <ellipse cx="124" cy="150" rx="10" ry="4" transform="rotate(-42 124 150)" fill="#4ADE80" stroke="#15803D" strokeWidth="1" />
        {/* Dainty Hanging Gold-Red Lantern */}
        <line x1="166" y1="62" x2="166" y2="86" stroke="#FCD34D" strokeWidth="1.5" />
        <rect x="160" y="85" width="12" height="3.5" rx="1.5" fill="#F59E0B" />
        <ellipse cx="166" cy="100" rx="10" ry="12" fill="#EF4444" stroke="#FCD34D" strokeWidth="1.4" />
        <path d="M166 88 V112 M160 90 C162 98, 162 102, 160 110 M172 90 C170 98, 170 102, 172 110" stroke="#FCD34D" strokeWidth="0.9" opacity="0.8" />
        <rect x="161" y="111" width="10" height="3" rx="1" fill="#F59E0B" />
        <line x1="166" y1="114" x2="166" y2="124" stroke="#FCD34D" strokeWidth="1.6" />
        {/* Pink Đào Blossoms */}
        {[
          { cx: 208, cy: 42, s: 1.15 },
          { cx: 136, cy: 70, s: 1.2 },
          { cx: 56, cy: 38, s: 0.95 },
          { cx: 200, cy: 150, s: 1.05 },
          { cx: 90, cy: 108, s: 1.1 },
          { cx: 32, cy: 118, s: 0.85 },
          { cx: 132, cy: 172, s: 0.9 },
          { cx: 98, cy: 42, s: 0.8 },
        ].map((b, idx) => (
          <g key={idx} transform={`translate(${b.cx} ${b.cy}) scale(${b.s})`}>
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-8"
                rx="5"
                ry="6.6"
                transform={`rotate(${deg})`}
                fill="#FBCFE8"
                stroke="#F472B6"
                strokeWidth="0.9"
              />
            ))}
            <circle cx="0" cy="0" r="3.6" fill="#DB2777" />
            <circle cx="0" cy="0" r="1.5" fill="#FDE047" />
          </g>
        ))}
      </svg>

      {/* Main Centered Content */}
      <div className="relative z-10 max-w-3xl mx-auto text-center space-y-4">
        {/* Top Tag */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-black/25 border border-amber-300/45 text-amber-200 text-[11px] sm:text-xs font-bold tracking-wide">
          <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>CHÀO XUÂN ĐINH MÙI 2027</span>
          <span className="opacity-50">•</span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3 h-3 text-amber-300" />
            06/02/2027 (Mùng 1 Tết)
          </span>
        </div>

        {/* Heading */}
        <div className="space-y-1">
          <h2
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-amber-300 to-yellow-100 drop-shadow-xs"
          >
            Đếm Ngược Tết Âm Lịch 2027
          </h2>
          <p className="text-xs sm:text-sm text-rose-100/90">
            Cùng DopiSery đón mùa xuân Đinh Mùi an khang, trọn vẹn công việc trước thềm năm mới
          </p>
        </div>

        {/* Real-Time Lunar New Year 2027 Countdown */}
        {countdown.isArrived ? (
          <div className="inline-flex flex-col items-center gap-1 px-6 py-4 rounded-2xl bg-black/25 border border-amber-300/50">
            <span className="text-lg sm:text-2xl font-extrabold text-amber-300">
              Chúc Mừng Năm Mới Đinh Mùi 2027!
            </span>
            <span className="text-xs sm:text-sm text-amber-100/90">
              Kính chúc bạn một năm mới An Khang – Thịnh Vượng – Vạn Sự Như Ý
            </span>
          </div>
        ) : (
          <div
            className="grid grid-cols-4 gap-2 sm:gap-3.5 max-w-md mx-auto pt-1"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {[
              { value: pad2(countdown.days), label: 'Ngày' },
              { value: pad2(countdown.hours), label: 'Giờ' },
              { value: pad2(countdown.minutes), label: 'Phút' },
              { value: pad2(countdown.seconds), label: 'Giây' },
            ].map((unit) => (
              <div
                key={unit.label}
                className="rounded-2xl bg-black/25 backdrop-blur-sm border border-amber-300/35 px-2 py-3 sm:py-3.5 shadow-inner"
              >
                <div className="text-2xl sm:text-4xl font-extrabold text-amber-300 leading-none tracking-tight">
                  {unit.value}
                </div>
                <div className="text-[11px] sm:text-xs font-semibold text-amber-100/85 uppercase tracking-wider mt-1.5">
                  {unit.label}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Inline Falling Blossom Density Controls */}
        <div className="pt-2 flex flex-wrap items-center justify-center gap-2 text-xs">
          <span className="text-amber-100/90 font-semibold">
            Hoa lá xuân rơi:
          </span>
          <div
            role="group"
            aria-label="Chọn mật độ hiệu ứng hoa lá xuân rơi"
            className="inline-flex items-center gap-1 p-1 rounded-full bg-black/30 border border-amber-300/30"
          >
            {SPRING_FX_OPTIONS.map((opt) => {
              const isActive = level === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLevel(opt.id)}
                  aria-pressed={isActive}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-amber-300 to-yellow-400 text-[#6B0F1A] shadow-xs'
                      : 'text-amber-100/85 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
