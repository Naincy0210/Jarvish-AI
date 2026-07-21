/**
 * Simple full-width / inline loading indicator.
 */
export default function LoadingSpinner({ label = "Loading…" }) {
  return (
    <div className="flex items-center justify-center gap-3 py-8 text-sm text-slate-500">
      <span
        className="h-5 w-5 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600"
        aria-hidden
      />
      <span className="animate-pulse-soft">{label}</span>
    </div>
  );
}
