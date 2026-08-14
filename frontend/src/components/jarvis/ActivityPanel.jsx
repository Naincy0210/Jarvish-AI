import { Cpu, Search, FileText, Brain, Sparkles, Volume2, CircleCheck as CheckCircle2 } from "lucide-react";

const ICONS = {
  thinking: Cpu, searching: Search, reading: FileText, retrieving: Brain,
  generating: Sparkles, speaking: Volume2, done: CheckCircle2,
};
const LABELS = {
  thinking: "Processing request", searching: "Searching knowledge base",
  reading: "Reading document", retrieving: "Retrieving information",
  generating: "Generating response", speaking: "Speaking response", done: "Complete",
};

export default function ActivityPanel({ activities = [], active = false }) {
  if (activities.length === 0 && !active) return null;

  return (
    <div className="panel w-full space-y-1.5 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="hud-cyan">System Activity</span>
        <div className="flex items-center gap-1.5">
          <span className={`h-1.5 w-1.5 rounded-full ${active ? "animate-pulse bg-jarvis-green" : "bg-jarvis-muted"}`} />
          <span className="hud-text">{active ? "Active" : "Idle"}</span>
        </div>
      </div>
      <div className="space-y-1">
        {activities.map((act, i) => {
          const Icon = ICONS[act.type] || Cpu;
          const label = LABELS[act.type] || act.label || "Processing";
          const isCurrent = i === activities.length - 1 && active;
          return (
            <div key={`${act.type}-${i}`}
              className={`flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs animate-slide-in ${
                isCurrent ? "bg-jarvis-cyan/5 text-jarvis-cyan" : "text-jarvis-text-dim"}`}>
              <Icon size={12} className={isCurrent ? "animate-pulse" : ""}
                style={{ color: isCurrent ? "#00e5ff" : "#5a6b8a" }} />
              <span className="flex-1">{label}</span>
              {act.type === "done" ? <CheckCircle2 size={12} className="text-jarvis-green" />
                : isCurrent ? (
                  <div className="flex gap-0.5">
                    {[0,1,2].map((d) => (
                      <span key={d} className="h-1 w-1 rounded-full bg-jarvis-cyan animate-pulse"
                        style={{ animationDelay: `${d*0.15}s` }} />
                    ))}
                  </div>
                ) : <CheckCircle2 size={10} className="text-jarvis-muted/40" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
