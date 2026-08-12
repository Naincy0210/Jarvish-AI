import { useState } from "react";
import { Copy, Check, RefreshCw, RotateCcw, Square } from "lucide-react";

export default function MessageActions({ messageId, onRegenerate, onRetry, onStop, isGenerating = false, canRegenerate = true }) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    const el = document.getElementById(`msg-content-${messageId}`);
    if (el) {
      const text = el.innerText || el.textContent || "";
      navigator.clipboard.writeText(text).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    }
  }

  if (isGenerating) {
    return (
      <div className="mt-1.5 flex items-center gap-1">
        <button type="button" onClick={onStop}
          className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-medium text-jarvis-text-dim transition hover:text-jarvis-red"
          title="Stop generation">
          <Square size={10} fill="currentColor" /> Stop
        </button>
      </div>
    );
  }

  return (
    <div className="mt-1.5 flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
      <button type="button" onClick={handleCopy}
        className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-medium text-jarvis-text-dim transition hover:bg-jarvis-panel/40 hover:text-jarvis-cyan"
        title="Copy">
        {copied ? (<><Check size={10} className="text-jarvis-green" /><span className="text-jarvis-green">Copied</span></>)
                : (<><Copy size={10} /><span>Copy</span></>)}
      </button>
      {canRegenerate && onRegenerate && (
        <button type="button" onClick={onRegenerate}
          className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-medium text-jarvis-text-dim transition hover:bg-jarvis-panel/40 hover:text-jarvis-cyan"
          title="Regenerate">
          <RefreshCw size={10} /> <span>Regenerate</span>
        </button>
      )}
      {onRetry && (
        <button type="button" onClick={onRetry}
          className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-medium text-jarvis-text-dim transition hover:bg-jarvis-panel/40 hover:text-jarvis-cyan"
          title="Retry">
          <RotateCcw size={10} /> <span>Retry</span>
        </button>
      )}
    </div>
  );
}
