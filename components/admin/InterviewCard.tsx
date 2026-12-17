import Link from "next/link";
import type { AdminInterviewListItem } from "@/lib/db";
import { PHASES } from "@/lib/phases";

const dateFormat = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

type InterviewCardProps = {
  interview: AdminInterviewListItem;
  firstAnswer?: string;
};

export default function InterviewCard({
  interview,
  firstAnswer,
}: InterviewCardProps) {
  const phase = PHASES[interview.phase - 1];
  const isDone = interview.status === "done";
  const preview = firstAnswer?.trim() || "No answer yet.";

  return (
    <Link
      href={`/admin/${interview.id}`}
      className="block rounded-2xl border border-zinc-200 bg-white p-5 transition hover:border-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-600 dark:focus-visible:ring-zinc-100/20"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
          {dateFormat.format(new Date(interview.created_at))}
        </p>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
            isDone
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
          }`}
        >
          {isDone ? "Done" : "Active"}
        </span>
      </div>

      <p className="mt-3 line-clamp-2 text-base leading-7 text-zinc-900 dark:text-zinc-100">
        {preview}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
        <span>
          Phase {interview.phase}: {phase.name}
        </span>
        <span aria-hidden="true">·</span>
        <span>{interview.summary_at ? "Summary saved" : "No summary"}</span>
      </div>
    </Link>
  );
}
