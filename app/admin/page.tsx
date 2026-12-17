import { Suspense } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import InterviewCard from "@/components/admin/InterviewCard";
import { requireAdminPage } from "@/lib/admin";
import { getFirstAnswers, listInterviews } from "@/lib/db";

async function AdminContent() {
  await requireAdminPage();

  const interviews = await listInterviews();
  const firstAnswers = await getFirstAnswers(
    interviews.map((interview) => interview.id),
  );

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-8 sm:px-6 sm:py-12">
      <AdminHeader />

      {interviews.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-zinc-300 p-8 text-center dark:border-zinc-700">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No interviews yet.
          </p>
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {interviews.map((interview) => (
            <li key={interview.id}>
              <InterviewCard
                interview={interview}
                firstAnswer={firstAnswers[interview.id]}
              />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

function AdminLoading() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-5 py-12">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">Loading…</p>
    </main>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminContent />
    </Suspense>
  );
}
