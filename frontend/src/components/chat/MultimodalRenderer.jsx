const typeLabel = {
  image: "Image",
  diagram: "Diagram",
  chart: "Chart",
  flowchart: "Flowchart",
  default: "Visual",
};

const typeIcon = {
  image: "🖼️",
  diagram: "🧩",
  chart: "📊",
  flowchart: "🔀",
  default: "🧠",
};

function resolveSrc(visual) {
  if (visual?.data) {
    return visual.data;
  }
  if (visual?.url) {
    return visual.url;
  }
  return null;
}

function safeSvgDataUri(svg) {
  if (!svg || typeof svg !== "string") {
    return null;
  }
  // Encode SVG as a base64 data URI so it renders in an <img> tag.
  // Script execution is blocked inside <img> elements, preventing XSS.
  try {
    const encoded = btoa(unescape(encodeURIComponent(svg)));
    return `data:image/svg+xml;base64,${encoded}`;
  } catch {
    return null;
  }
}

export default function MultimodalRenderer({ visuals = [] }) {
  if (!Array.isArray(visuals) || visuals.length === 0) {
    return null;
  }

  return (
    <div className="mt-3 space-y-2">
      {visuals.map((visual) => {
        const src = resolveSrc(visual);
        const type = visual?.type || "image";
        const label = typeLabel[type] || typeLabel.default;
        const icon = typeIcon[type] || typeIcon.default;
        const altText = visual?.alt || visual?.title || `${label} response`;
        const svgSrc = visual?.svg ? safeSvgDataUri(visual.svg) : null;

        return (
          <div
            key={visual?.id || `${type}-${Math.random()}`}
            className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950"
          >
            {svgSrc ? (
              <img
                src={svgSrc}
                alt={altText}
                className="h-auto w-full object-contain bg-white p-3 dark:bg-slate-950"
              />
            ) : src ? (
              <img
                src={src}
                alt={altText}
                className="h-auto w-full object-cover"
              />
            ) : (
              <div className="p-3 text-sm text-slate-600 dark:text-slate-300">
                <div className="mb-1 flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-100">
                  <span>{icon}</span>
                  <span>{label}</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {visual?.description || "Visual content is attached to this answer."}
                </p>
              </div>
            )}

            {(visual?.title || visual?.description) && (
              <div className="border-t border-slate-200 bg-white/80 px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-300">
                {visual?.title && <p className="font-semibold text-slate-700 dark:text-slate-100">{visual.title}</p>}
                {visual?.description && <p className="mt-1">{visual.description}</p>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
