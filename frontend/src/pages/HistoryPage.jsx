/**
 * Chat history shell — GET /chat-history in Module 6.
 */
export default function HistoryPage() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold">Chat History</h2>
        <p className="mt-1 text-sm text-slate-500">
          Past conversations stored in PostgreSQL.
        </p>
      </div>
      <div className="card flex h-64 items-center justify-center text-sm text-slate-400">
        History list will load from GET /chat-history
      </div>
    </div>
  );
}
