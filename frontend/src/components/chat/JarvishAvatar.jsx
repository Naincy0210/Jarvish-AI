const modeCopy = {
  idle: {
    title: "Jarvish is ready",
    subtitle: "Ask me anything when you’re ready.",
  },
  listening: {
    title: "Listening",
    subtitle: "I’m tuned in to your next question.",
  },
  thinking: {
    title: "Thinking",
    subtitle: "I’m composing a thoughtful response.",
  },
  speaking: {
    title: "Speaking",
    subtitle: "I’m sharing the answer now.",
  },
};

const expressionCopy = {
  happy: {
    title: "Happy",
    subtitle: "I’m feeling upbeat and ready to help.",
  },
  neutral: {
    title: "Neutral",
    subtitle: "I’m calm and attentive.",
  },
  thinking: {
    title: "Thinking",
    subtitle: "I’m considering the best response.",
  },
  excited: {
    title: "Excited",
    subtitle: "I’m energized and eager to engage.",
  },
  sad: {
    title: "Sad",
    subtitle: "I’m keeping a gentle and supportive tone.",
  },
  concerned: {
    title: "Concerned",
    subtitle: "I’m tuned in to what matters most.",
  },
  serious: {
    title: "Serious",
    subtitle: "I’m focused and attentive.",
  },
  speaking: {
    title: "Speaking",
    subtitle: "I’m sharing the answer now.",
  },
  listening: {
    title: "Listening",
    subtitle: "I’m tuned in to your next question.",
  },
};

const expressionStyles = {
  happy: {
    browLeft: "M81 108c8-8 17-10 27-10",
    browRight: "M128 108c10-8 18-10 29-8",
    mouth: "M104 159c7 8 20 10 26 10 8 0 17-3 24-10",
    mouthTransform: "translate(0,-2) rotate(-4deg)",
    mouthWidth: 5.5,
    eyeRadius: 4.4,
    eyeTransform: "translate(0,-1)",
  },
  neutral: {
    browLeft: "M81 110c8-4 16-6 26-5",
    browRight: "M128 110c10-4 18-6 29-5",
    mouth: "M104 157c7 8 20 8 26 8 8 0 17-2 24-8",
    mouthTransform: "translate(0,0)",
    mouthWidth: 5.5,
    eyeRadius: 4.3,
    eyeTransform: "translate(0,0)",
  },
  thinking: {
    browLeft: "M80 109c8-6 16-8 25-6",
    browRight: "M129 109c10-6 17-8 27-6",
    mouth: "M104 156c7 6 20 6 26 6 8 0 16-2 24-6",
    mouthTransform: "translate(0,-1) rotate(-2deg)",
    mouthWidth: 5.2,
    eyeRadius: 4.2,
    eyeTransform: "translate(0,-1)",
  },
  excited: {
    browLeft: "M77 108c10-10 22-13 32-10",
    browRight: "M129 108c10-10 22-13 32-10",
    mouth: "M100 156c8 12 24 16 30 16 10 0 22-6 30-16",
    mouthTransform: "translate(0,-3) rotate(-2deg)",
    mouthWidth: 6.6,
    eyeRadius: 4.8,
    eyeTransform: "translate(0,-2)",
  },
  sad: {
    browLeft: "M80 113c8-3 15-4 24-2",
    browRight: "M129 113c9-3 16-4 25-2",
    mouth: "M104 160c7 5 20 5 26 5 8 0 16-2 24-5",
    mouthTransform: "translate(0,4) rotate(4deg)",
    mouthWidth: 5.4,
    eyeRadius: 4.2,
    eyeTransform: "translate(0,2)",
  },
  concerned: {
    browLeft: "M78 113c10-8 17-9 28-7",
    browRight: "M129 113c10-8 17-9 28-7",
    mouth: "M103 157c7 4 20 4 26 4 8 0 16-2 24-4",
    mouthTransform: "translate(0,1) rotate(2deg)",
    mouthWidth: 5.4,
    eyeRadius: 4.3,
    eyeTransform: "translate(0,0)",
  },
  serious: {
    browLeft: "M80 111c8-3 16-3 26-1",
    browRight: "M129 111c9-3 17-3 27-1",
    mouth: "M104 158c7 3 20 3 26 3 8 0 16-2 24-3",
    mouthTransform: "translate(0,0)",
    mouthWidth: 5.2,
    eyeRadius: 4.2,
    eyeTransform: "translate(0,0)",
  },
  speaking: {
    browLeft: "M80 110c8-4 16-6 25-4",
    browRight: "M128 110c10-4 18-6 29-4",
    mouth: "M103 156c8 10 24 10 30 10 10 0 21-4 29-10",
    mouthTransform: "translate(0,-1)",
    mouthWidth: 6.2,
    eyeRadius: 4.3,
    eyeTransform: "translate(0,0)",
  },
  listening: {
    browLeft: "M80 110c8-4 16-5 25-4",
    browRight: "M128 110c10-4 18-5 29-4",
    mouth: "M103 158c8 5 21 5 27 5 8 0 18-2 24-5",
    mouthTransform: "translate(0,0)",
    mouthWidth: 5.3,
    eyeRadius: 4.3,
    eyeTransform: "translate(0,0)",
  },
  confused: {
    browLeft: "M80 113c8-6 16-8 25-5",
    browRight: "M129 108c10-4 17-6 27-8",
    mouth: "M104 158c7 6 20 2 26 2 8 0 16 4 24 0",
    mouthTransform: "translate(0,-1) rotate(4deg)",
    mouthWidth: 5.2,
    eyeRadius: 4.2,
    eyeTransform: "translate(0,0)",
  },
};

export default function JarvishAvatar({ mode = "idle", expression = null }) {
  const resolvedExpression =
    mode === "speaking"
      ? "speaking"
      : mode === "listening"
        ? "listening"
        : mode === "thinking"
          ? "thinking"
          : expression || "neutral";

  const activeCopy = expressionCopy[resolvedExpression] || expressionCopy.neutral;
  const style = expressionStyles[resolvedExpression] || expressionStyles.neutral;
  const modeClass = ["idle", "listening", "thinking", "speaking"].includes(mode)
    ? `avatar-${mode}`
    : "avatar-idle";

  return (
    <div className={`avatar-shell ${modeClass} transition-all duration-300`}>
      <div className="avatar-glow" />
      <svg viewBox="0 0 240 280" className="avatar-figure transition-all duration-300" role="img" aria-label="Jarvish AI avatar">
        <defs>
          <linearGradient id="avatarSkin" x1="0%" x2="100%" y1="0%" y2="100%">
            <stop offset="0%" stopColor="#fde7d8" />
            <stop offset="100%" stopColor="#f3c49b" />
          </linearGradient>
          <linearGradient id="avatarHair" x1="0%" x2="100%" y1="0%" y2="100%">
            <stop offset="0%" stopColor="#1f2937" />
            <stop offset="100%" stopColor="#111827" />
          </linearGradient>
        </defs>

        <circle cx="120" cy="140" r="92" fill="rgba(14,165,233,0.14)" />
        <path
          d="M66 116c6-42 35-74 78-74 38 0 68 26 78 67-16-17-34-24-60-24-31 0-56 10-96 31Z"
          fill="url(#avatarHair)"
        />
        <path
          d="M73 182c10-20 42-38 74-38 32 0 61 15 77 39l-7 37H80l-7-38Z"
          fill="#0f172a"
          opacity="0.85"
        />
        <circle cx="120" cy="128" r="74" fill="url(#avatarSkin)" />
        <path
          d="M56 110c8-34 35-58 64-58 30 0 58 24 66 58-20-15-48-24-71-24-24 0-44 6-59 24Z"
          fill="url(#avatarHair)"
        />
        <path
          d="M84 134c9-21 30-31 35-31 16 0 33 9 39 31-12 10-28 15-39 15-14 0-27-4-35-15Z"
          fill="#1f2937"
          opacity="0.9"
        />
        <circle cx="94" cy="126" r="10" fill="#111827" />
        <circle cx="146" cy="126" r="10" fill="#111827" />
        <circle cx="94" cy="126" r={style.eyeRadius} fill="#fef3c7" transform={style.eyeTransform} />
        <circle cx="146" cy="126" r={style.eyeRadius} fill="#fef3c7" transform={style.eyeTransform} />
        <path
          className="avatar-brow transition-all duration-300"
          d={style.browLeft}
          fill="none"
          stroke="#7c3a1f"
          strokeOpacity="0.22"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          className="avatar-brow transition-all duration-300"
          d={style.browRight}
          fill="none"
          stroke="#7c3a1f"
          strokeOpacity="0.22"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          className="avatar-mouth transition-all duration-300"
          d={style.mouth}
          fill="none"
          stroke="#9a2b2b"
          strokeWidth={style.mouthWidth}
          strokeLinecap="round"
          transform={style.mouthTransform}
        />
        <path d="M88 104c10-15 32-22 42-22 16 0 29 8 41 23" fill="none" stroke="#7c3a1f" strokeOpacity="0.18" strokeWidth="8" strokeLinecap="round" />
        <rect x="96" y="175" width="48" height="36" rx="18" fill="#0f172a" opacity="0.85" />
        <path d="M84 186c8-11 20-17 36-17 16 0 28 6 40 17" fill="none" stroke="#f8f1ff" strokeOpacity="0.8" strokeWidth="8" strokeLinecap="round" />
        <path d="M74 208c16 18 34 27 46 27 14 0 31-8 46-27" fill="none" stroke="#f59e0b" strokeOpacity="0.45" strokeWidth="10" strokeLinecap="round" />
      </svg>

      <div className="avatar-bubble">
        <div className="avatar-bubble-dot" />
        <div className="avatar-bubble-dot" />
        <div className="avatar-bubble-dot" />
      </div>

      <div className="avatar-caption">
        <p className="avatar-caption-title">{activeCopy.title}</p>
        <p className="avatar-caption-subtitle">{activeCopy.subtitle}</p>
      </div>
    </div>
  );
}
