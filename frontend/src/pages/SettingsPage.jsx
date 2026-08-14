import { useNavigate } from "react-router-dom";
import { ArrowLeft, Volume2, VolumeX, Activity, Zap, Sparkles } from "lucide-react";
import { useSettings } from "../context/SettingsContext";

function Toggle({ enabled, onClick, label, description, icon: Icon }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-jarvis-border bg-jarvis-panel/40 p-4">
      <div className="flex items-start gap-3">
        {Icon && <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-jarvis-cyan/10 text-jarvis-cyan"><Icon size={16} /></div>}
        <div>
          <p className="text-sm font-medium text-jarvis-text">{label}</p>
          {description && <p className="mt-0.5 text-xs text-jarvis-text-dim">{description}</p>}
        </div>
      </div>
      <button type="button" onClick={onClick}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${enabled ? "bg-jarvis-cyan/80" : "bg-jarvis-border"}`}
        role="switch" aria-checked={enabled}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition ${enabled ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const { settings, toggleSetting } = useSettings();
  const navigate = useNavigate();

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-2xl space-y-5 p-4 md:p-6">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => navigate("/chat")} className="btn-ghost !px-2"><ArrowLeft size={18} /></button>
          <div>
            <h2 className="font-display text-xl font-bold text-white">Settings</h2>
            <p className="text-xs text-jarvis-text-dim">Configure your J.A.R.V.I.S experience</p>
          </div>
        </div>

        <div className="space-y-3">
          <p className="hud-cyan">Voice</p>
          <Toggle icon={settings.voiceResponses ? Volume2 : VolumeX}
            label="Voice responses" description="J.A.R.V.I.S speaks replies aloud"
            enabled={settings.voiceResponses} onClick={() => toggleSetting("voiceResponses")} />
          <Toggle icon={Zap}
            label="Voice interruption" description="Stop current speech when sending a new message"
            enabled={settings.voiceInterrupt} onClick={() => toggleSetting("voiceInterrupt")} />
        </div>

        <div className="space-y-3">
          <p className="hud-cyan">Interface</p>
          <Toggle icon={Activity}
            label="Activity panel" description="Show real-time system activity monitor"
            enabled={settings.activityPanel} onClick={() => toggleSetting("activityPanel")} />
          <Toggle icon={Sparkles}
            label="Quick actions" description="Show suggestion chips on the welcome screen"
            enabled={settings.showQuickActions} onClick={() => toggleSetting("showQuickActions")} />
        </div>
      </div>
    </div>
  );
}
