"use client";

import { useState } from "react";
import type { InterviewStatus } from "@/lib/db";

const dateTimeFormat = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "UTC",
});

type SummaryPanelProps = {
  interviewId: string;
  status: InterviewStatus;
  initialSummary: string | null;
  initialSummaryAt: string | null;
};

export default function SummaryPanel({
  interviewId,
  status,
  initialSummary,
  initialSummaryAt,
}: SummaryPanelProps) {
  const [summary, setSummary] = useState(initialSummary);
  const [summaryAt, setSummaryAt] = useState(initialSummaryAt);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isDone = status === "done";

  async function handleSummarize() {
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/admin/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: interviewId }),
      });

      const data = await response.json().catch(() => null);

      if (
        response.ok &&
        typeof data?.summary === "string" &&
        typeof data?.summaryAt === "string"
      ) {
        setSummary(data.summary);
        setSummaryAt(data.summaryAt);
        return;
      }

      setError(
        typeof data?.error === "string"
          ? data.error
          : "Could not create the summary. Please try again.",
      );
    } catch {
      setError("Network problem. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-labelledby="summary-heading"
      className="rounded-2xl border border-zinc-200 bg-zinc-50 p-5 dark:border-zinc-800 dark:bg-zinc-900/50"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2
            id="summary-heading"
            className="text-lg font-semibold tracking-tight"
          >
            Summary
          </h2>
          {summaryAt ? (
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              {dateTimeFormat.format(new Date(summaryAt))} UTC
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={handleSummarize}
          disabled={!isDone || loading}
          className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          {loading ? "Summarizing…" : summary ? "Regenerate" : "Summarize"}
        </button>
      </div>

      {!isDone ? (
        <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
          Finish the interview to summarize.
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="mt-3 text-sm text-red-600 dark:text-red-400"
        >
          {error}
        </p>
      ) : null}

      {summary ? (
        <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-700 dark:text-zinc-300">
          {summary}
        </p>
      ) : isDone ? (
        <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
          No summary yet.
        </p>
      ) : null}
    </section>
  );
}
