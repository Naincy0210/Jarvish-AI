import { useEffect, useState } from "react";

const STATE_CONFIG = {
  idle:      { color: "#00e5ff", label: "ONLINE",     rings: 2, speed: "slow" },
  listening: { color: "#22c55e", label: "LISTENING",  rings: 3, speed: "fast" },
  thinking:  { color: "#f59e0b", label: "PROCESSING", rings: 3, speed: "medium" },
  speaking:  { color: "#1b8fff", label: "SPEAKING",   rings: 4, speed: "fast" },
  happy:     { color: "#22c55e", label: "ONLINE",     rings: 2, speed: "slow" },
  neutral:   { color: "#00e5ff", label: "ONLINE",     rings: 2, speed: "slow" },
  excited:   { color: "#00e5ff", label: "ONLINE",     rings: 3, speed: "fast" },
  confused:  { color: "#f59e0b", label: "ANALYZING",  rings: 2, speed: "medium" },
  concerned: { color: "#f59e0b", label: "MONITORING", rings: 2, speed: "slow" },
  serious:   { color: "#1b8fff", label: "PROCESSING", rings: 2, speed: "slow" },
};

const SPEEDS = {
  slow:   { dur: 8, rev: 6 },
  medium: { dur: 5, rev: 4 },
  fast:   { dur: 3, rev: 2.5 },
};

export default function JarvisAvatar({ state = "idle", size = 120 }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 100);
    return () => clearInterval(id);
  }, []);

  const cfg = STATE_CONFIG[state] || STATE_CONFIG.idle;
  const color = cfg.color;
  const spd = SPEEDS[cfg.speed];
  const showWave = state === "speaking" || state === "listening";
  const showPulse = state === "thinking";

  return (
    <div className="relative flex flex-col items-center justify-center" style={{ width: size, height: size }}>
      <div className="absolute inset-0 rounded-full animate-glow-pulse"
        style={{ background: `radial-gradient(circle, ${color}30 0%, transparent 70%)`, filter: "blur(20px)" }} />

      {showPulse && [0, 1, 2].map((i) => (
        <div key={`p${i}`} className="absolute rounded-full border animate-pulse-ring"
          style={{ width: size * 0.5, height: size * 0.5, borderColor: `${color}40`, animationDelay: `${i * 0.6}s` }} />
      ))}

      {Array.from({ length: cfg.rings }).map((_, i) => {
        const rs = size * (0.55 + i * 0.18);
        const rev = i % 2 === 1;
        const segs = i === 0 ? 2 : i === 1 ? 3 : 4;
        return (
          <div key={`r${i}`} className="absolute rounded-full"
            style={{ width: rs, height: rs, border: `1px solid ${color}30`,
              animation: `${rev ? "spin-reverse" : "spin-slow"} ${rev ? spd.rev : spd.dur}s linear infinite` }}>
            {Array.from({ length: segs }).map((_, s) => {
              const ang = (360 / segs) * s;
              return <div key={`s${s}`} className="absolute h-1 w-1 rounded-full"
                style={{ background: color, boxShadow: `0 0 4px ${color}`,
                  top: "50%", left: "50%", transform: `rotate(${ang}deg) translateX(${rs / 2}px)` }} />;
            })}
          </div>
        );
      })}

      <div className="relative flex items-center justify-center rounded-full"
        style={{ width: size * 0.35, height: size * 0.35,
          background: `radial-gradient(circle at 35% 35%, ${color}, ${color}80 40%, ${color}20 70%)`,
          boxShadow: `0 0 20px ${color}80, inset 0 0 10px ${color}40` }}>
        <div className="absolute inset-0 rounded-full opacity-60"
          style={{ background: "radial-gradient(circle at 50% 50%, white 0%, transparent 30%)",
            animation: "pulseSoft 2s ease-in-out infinite" }} />
        {showWave ? (
          <div className="absolute flex items-center gap-0.5">
            {[0,1,2,3,4].map((i) => (
              <div key={`w${i}`} className="w-0.5 rounded-full bg-white"
                style={{ height: `${4 + Math.abs(Math.sin(tick * 0.15 + i * 0.7)) * 10}px`,
                  animation: `wave 0.${4+i}s ease-in-out infinite`, animationDelay: `${i*0.1}s` }} />
            ))}
          </div>
        ) : (
          <svg width={size * 0.2} height={size * 0.2} viewBox="0 0 20 20" className="opacity-80">
            <polygon points="10,2 17,6 17,14 10,18 3,14 3,6" fill="none" stroke={color} strokeWidth="0.5"
              style={{ filter: `drop-shadow(0 0 2px ${color})` }} />
          </svg>
        )}
      </div>

      <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap">
        <span className="hud-cyan" style={{ color: `${color}cc` }}>{cfg.label}</span>
      </div>
    </div>
  );
}
