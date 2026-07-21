const cards = [
  { title: "Attendance", value: "—", hint: "Module 6 + analytics API" },
  { title: "Emotion Analytics", value: "—", hint: "DeepFace emotion logs" },
  { title: "Chat Statistics", value: "—", hint: "Messages & sessions" },
  { title: "Learning Progress", value: "—", hint: "Knowledge engagement" },
  { title: "Daily Usage", value: "—", hint: "Minutes active today" },
];

/**
 * Dashboard shell — live charts/data connected in Module 6/7.
 */
export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">Dashboard</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Overview of attendance, emotions, chat activity, and learning progress.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <article key={card.title} className="card">
            <p className="text-sm font-medium text-slate-500">{card.title}</p>
            <p className="mt-2 font-display text-3xl font-bold text-brand-600">
              {card.value}
            </p>
            <p className="mt-2 text-xs text-slate-400">{card.hint}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
