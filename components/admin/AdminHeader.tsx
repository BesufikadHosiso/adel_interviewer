export default function AdminHeader() {
  return (
    <header className="flex items-start justify-between gap-4">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Private
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Interview results
        </h1>
      </div>
      <form action="/api/admin/logout" method="post">
        <button
          type="submit"
          className="rounded-xl border border-zinc-300 px-4 py-2 text-sm font-medium transition hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          Log out
        </button>
      </form>
    </header>
  );
}
