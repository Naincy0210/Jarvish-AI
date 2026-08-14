export default function LoadingSpinner({ label = "Loading…" }) {
  return (
    <div className="flex items-center justify-center gap-3 py-8 text-sm text-jarvis-text-dim">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-jarvis-border border-t-jarvis-cyan" aria-hidden />
      <span className="animate-pulse-soft">{label}</span>
    </div>
  );
}
