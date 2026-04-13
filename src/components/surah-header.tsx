"use client";

interface SurahHeaderProps {
  surahNumber: number;
  className?: string;
}

export function SurahHeader({ surahNumber, className }: SurahHeaderProps) {
  const paddedId = String(surahNumber).padStart(3, "0");

  return (
    <div className={`w-full my-1 relative ${className ?? ""}`} dir="rtl">
      {/* SVG decorative frame */}
      <svg
        viewBox="0 0 600 70"
        className="w-full h-auto text-foreground"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Outer frame */}
        <rect
          x="38" y="3" width="524" height="64" rx="7"
          fill="none" stroke="currentColor" strokeWidth="1.6"
        />
        {/* Inner frame */}
        <rect
          x="43" y="8" width="514" height="54" rx="5"
          fill="none" stroke="currentColor" strokeWidth="0.6" opacity="0.4"
        />

        {/* Decorative line accents */}
        <line x1="80" y1="3" x2="80" y2="8" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />
        <line x1="80" y1="62" x2="80" y2="67" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />
        <line x1="520" y1="3" x2="520" y2="8" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />
        <line x1="520" y1="62" x2="520" y2="67" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />

        {/* Left medallion */}
        <g transform="translate(38, 35)">
          <path d="M0,-32 Q-32,-16 -32,0 Q-32,16 0,32 Q32,16 32,0 Q32,-16 0,-32Z" style={{ fill: "var(--background)" }} />
          <path d="M0,-32 Q-32,-16 -32,0 Q-32,16 0,32 Q32,16 32,0 Q32,-16 0,-32Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M0,-24 Q-24,-12 -24,0 Q-24,12 0,24 Q24,12 24,0 Q24,-12 0,-24Z" fill="none" stroke="currentColor" strokeWidth="0.6" opacity="0.4" />
          <circle cx="0" cy="0" r="4" fill="none" stroke="currentColor" strokeWidth="0.6" opacity="0.35" />
          <circle cx="0" cy="0" r="1.5" fill="currentColor" opacity="0.3" />
          <circle cx="0" cy="-14" r="1.5" fill="currentColor" opacity="0.2" />
          <circle cx="0" cy="14" r="1.5" fill="currentColor" opacity="0.2" />
        </g>

        {/* Right medallion */}
        <g transform="translate(562, 35)">
          <path d="M0,-32 Q-32,-16 -32,0 Q-32,16 0,32 Q32,16 32,0 Q32,-16 0,-32Z" style={{ fill: "var(--background)" }} />
          <path d="M0,-32 Q-32,-16 -32,0 Q-32,16 0,32 Q32,16 32,0 Q32,-16 0,-32Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M0,-24 Q-24,-12 -24,0 Q-24,12 0,24 Q24,12 24,0 Q24,-12 0,-24Z" fill="none" stroke="currentColor" strokeWidth="0.6" opacity="0.4" />
          <circle cx="0" cy="0" r="4" fill="none" stroke="currentColor" strokeWidth="0.6" opacity="0.35" />
          <circle cx="0" cy="0" r="1.5" fill="currentColor" opacity="0.3" />
          <circle cx="0" cy="-14" r="1.5" fill="currentColor" opacity="0.2" />
          <circle cx="0" cy="14" r="1.5" fill="currentColor" opacity="0.2" />
        </g>
      </svg>

      {/* HTML text overlay — uses the surahnames font.
          The font maps "surah" -> calligraphic surah and "079" -> surah name. */}
      <div className="absolute inset-0 flex items-center justify-center">
        <span
          className="text-[clamp(1.4rem,5vw,2rem)] md:text-[2rem] text-foreground leading-none"
          style={{ fontFamily: "'surahnames'" }}
          translate="no"
        >
          <span>{paddedId}</span>
          <span>surah</span>
        </span>
      </div>
    </div>
  );
}
