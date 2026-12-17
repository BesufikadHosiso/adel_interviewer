"use client";

import { useState, type FormEvent } from "react";

const MAX_LENGTH = 1000;

type AnswerBoxProps = {
  onSend: (answer: string) => Promise<boolean>;
};

export default function AnswerBox({ onSend }: AnswerBoxProps) {
  const [answer, setAnswer] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = answer.trim();
    if (!text || sending) {
      return;
    }

    setSending(true);
    const saved = await onSend(text);
    if (saved) {
      setAnswer("");
    }
    setSending(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <label htmlFor="answer" className="sr-only">
        Your answer
      </label>
      <textarea
        id="answer"
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
        disabled={sending}
        maxLength={MAX_LENGTH}
        rows={3}
        placeholder="Type your answer…"
        className="w-full resize-none rounded-xl border border-zinc-300 bg-white px-4 py-3 text-base outline-none transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-100 dark:focus:ring-zinc-100/10"
      />
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          {answer.length}/{MAX_LENGTH}
        </span>
        <button
          type="submit"
          disabled={!answer.trim() || sending}
          className="rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          {sending ? "Sending…" : "Send"}
        </button>
      </div>
    </form>
  );
}
