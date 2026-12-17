"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { PhaseNumber } from "@/lib/phases";
import AnswerBox from "@/components/AnswerBox";
import ChatMessage from "@/components/ChatMessage";
import PhaseProgress from "@/components/PhaseProgress";

type Message = {
  id: number;
  sender: "ai" | "leader";
  content: string;
};

type InterviewChatProps = {
  phase: PhaseNumber;
  messages: Message[];
};

export default function InterviewChat({
  phase: initialPhase,
  messages: initialMessages,
}: InterviewChatProps) {
  const router = useRouter();
  const [phase, setPhase] = useState<PhaseNumber>(initialPhase);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  async function handleSend(answer: string): Promise<boolean> {
    setError("");

    try {
      const response = await fetch("/api/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setError(
          typeof data?.error === "string"
            ? data.error
            : "Could not save your answer. Please try again.",
        );
        return false;
      }

      if (!data || !Array.isArray(data.messages)) {
        setError("Something went wrong. Please try again.");
        return false;
      }

      setMessages((current) => [...current, ...(data.messages as Message[])]);

      if (data.phase === 1 || data.phase === 2 || data.phase === 3) {
        setPhase(data.phase);
      }
      setDone(Boolean(data.done));
      return true;
    } catch {
      setError("Network problem. Please try again.");
      return false;
    }
  }

  return (
    <main className="flex h-dvh flex-col bg-white dark:bg-zinc-950">
      <header className="border-b border-zinc-200 px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-4 dark:border-zinc-800">
        <div className="mx-auto w-full max-w-2xl">
          <h1 className="text-sm font-semibold">School Discovery Interview</h1>
          <div className="mt-3">
            <PhaseProgress phase={phase} />
          </div>
        </div>
      </header>

      <div
        className="flex-1 overflow-y-auto px-5 py-6"
        role="log"
        aria-live="polite"
      >
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
          {messages.map((message) => (
            <ChatMessage
              key={message.id}
              sender={message.sender}
              content={message.content}
            />
          ))}
          <div ref={bottomRef} />
        </div>
      </div>

      <footer className="border-t border-zinc-200 px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-zinc-800">
        <div className="mx-auto w-full max-w-2xl">
          {error ? (
            <p
              role="alert"
              className="mb-2 text-sm text-red-600 dark:text-red-400"
            >
              {error}
            </p>
          ) : null}

          {done ? (
            <button
              type="button"
              onClick={() => router.push("/done")}
              className="w-full rounded-xl bg-zinc-900 px-4 py-3 text-base font-medium text-white transition hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
            >
              Finish
            </button>
          ) : (
            <AnswerBox onSend={handleSend} />
          )}
        </div>
      </footer>
    </main>
  );
}
