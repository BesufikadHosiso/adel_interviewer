import Link from "next/link";

export default function DonePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">Thank you</h1>
      <p className="mt-3 max-w-sm text-base leading-7 text-zinc-600 dark:text-zinc-400">
        That is the end of the interview. You can close this page.
      </p>
      <Link
        href="/"
        className="mt-8 rounded-xl border border-zinc-300 px-5 py-2.5 text-sm font-medium transition hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
      >
        Back to start
      </Link>
    </main>
  );
}
