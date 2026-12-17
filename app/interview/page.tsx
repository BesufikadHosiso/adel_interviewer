import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import InterviewChat from "@/components/InterviewChat";
import { getInterview, getMessages } from "@/lib/db";
import { INTERVIEW_COOKIE, readInterviewToken } from "@/lib/session";

async function InterviewContent() {
  const cookieStore = await cookies();
  const interviewId = readInterviewToken(
    cookieStore.get(INTERVIEW_COOKIE)?.value,
  );

  if (!interviewId) {
    redirect("/");
  }

  const interview = await getInterview(interviewId);
  if (!interview) {
    redirect("/");
  }

  if (interview.status === "done") {
    redirect("/done");
  }

  const messages = await getMessages(interviewId);
  if (messages.length === 0) {
    redirect("/");
  }

  return (
    <InterviewChat
      phase={interview.phase}
      messages={messages.map(({ id, sender, content }) => ({
        id,
        sender,
        content,
      }))}
    />
  );
}

function InterviewLoading() {
  return (
    <main className="flex h-dvh items-center justify-center bg-white dark:bg-zinc-950">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        Loading interview…
      </p>
    </main>
  );
}

export default function InterviewPage() {
  return (
    <Suspense fallback={<InterviewLoading />}>
      <InterviewContent />
    </Suspense>
  );
}
