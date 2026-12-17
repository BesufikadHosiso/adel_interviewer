import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import InterviewTranscript from "@/components/admin/InterviewTranscript";
import SummaryPanel from "@/components/admin/SummaryPanel";
import { requireAdminPage } from "@/lib/admin";
import { getAdminInterview, getMessages } from "@/lib/db";
import { isUuid } from "@/lib/validation";

const dateFormat = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

async function InterviewDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPage();

  const { id } = await params;
  if (!isUuid(id)) {
    notFound();
  }

  const [interview, messages] = await Promise.all([
    getAdminInterview(id),
    getMessages(id),
  ]);

  if (!interview) {
    notFound();
  }

  const isDone = interview.status === "done";

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-8 sm:px-6 sm:py-12">
      <Link
        href="/admin"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
      >
        <span aria-hidden="true">←</span> All interviews
      </Link>

      <header className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Interview
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {dateFormat.format(new Date(interview.created_at))}
          </h1>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
            isDone
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
          }`}
        >
          {isDone ? "Done" : "Active"}
        </span>
      </header>

      <div className="mt-8 space-y-8">
        <SummaryPanel
          interviewId={interview.id}
          status={interview.status}
          initialSummary={interview.summary}
          initialSummaryAt={interview.summary_at}
        />
        <InterviewTranscript messages={messages} />
      </div>
    </main>
  );
}

function DetailLoading() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-5 py-12">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">Loading…</p>
    </main>
  );
}

export default function AdminInterviewPage({
  params,
}: PageProps<"/admin/[id]">) {
  return (
    <Suspense fallback={<DetailLoading />}>
      <InterviewDetailContent params={params} />
    </Suspense>
  );
}
