/**
 * User profile shell — GET /profile in Module 6.
 */
export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold">Profile</h2>
        <p className="mt-1 text-sm text-slate-500">
          Manage your account and face recognition profile photo.
        </p>
      </div>
      <div className="card space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-100 font-display text-xl font-bold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
            JA
          </div>
          <div>
            <p className="font-semibold">Jarvish User</p>
            <p className="text-sm text-slate-500">user@jarvish.ai</p>
          </div>
        </div>
        <p className="text-sm text-slate-400">
          Profile editing and face enrollment arrive with Modules 3 & 6.
        </p>
      </div>
    </div>
  );
}
