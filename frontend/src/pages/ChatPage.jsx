/**
 * Chat screen shell — LangGraph chat, avatar, webcam, emotion in Module 6.
 */
export default function ChatPage() {
  return (
    <div className="flex h-[calc(100vh-7.5rem)] flex-col gap-4 lg:flex-row">
      <section className="card flex min-h-0 flex-1 flex-col">
        <header className="mb-3 border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="font-display text-lg font-semibold">AI Chat</h2>
          <p className="text-xs text-slate-500">
            Planner → Memory → Knowledge → LLM workflow (Module 4)
          </p>
        </header>
        <div className="flex flex-1 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-400 dark:bg-slate-950">
          Conversation panel ready for Module 6 wiring
        </div>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => e.preventDefault()}
        >
          <input
            className="input-field"
            placeholder="Ask Jarvish anything…"
            disabled
          />
          <button type="submit" className="btn-primary" disabled>
            Send
          </button>
        </form>
      </section>

      <aside className="flex w-full flex-col gap-4 lg:w-80">
        <div className="card">
          <h3 className="font-display text-sm font-semibold">AI Avatar</h3>
          <div className="mt-3 flex h-40 items-center justify-center rounded-xl bg-gradient-to-br from-brand-100 to-sky-100 text-sm text-brand-700 dark:from-brand-950 dark:to-slate-900 dark:text-brand-300">
            Avatar panel
          </div>
        </div>
        <div className="card">
          <h3 className="font-display text-sm font-semibold">Webcam & Emotion</h3>
          <div className="mt-3 flex h-32 items-center justify-center rounded-xl bg-slate-100 text-xs text-slate-400 dark:bg-slate-950">
            Webcam · Happy / Neutral / Sad / Angry / Surprised
          </div>
        </div>
      </aside>
    </div>
  );
}
