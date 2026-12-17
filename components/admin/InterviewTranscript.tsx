import type { StoredMessage } from "@/lib/db";
import { PHASES } from "@/lib/phases";

type InterviewTranscriptProps = {
  messages: StoredMessage[];
};

export default function InterviewTranscript({
  messages,
}: InterviewTranscriptProps) {
  return (
    <section aria-labelledby="transcript-heading" className="space-y-6">
      <h2
        id="transcript-heading"
        className="text-lg font-semibold tracking-tight"
      >
        Conversation
      </h2>

      {PHASES.map((phase) => {
        const phaseMessages = messages.filter(
          (message) => message.phase === phase.number,
        );
        if (phaseMessages.length === 0) {
          return null;
        }

        return (
          <div key={phase.number} className="space-y-3">
            <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              Phase {phase.number}: {phase.name}
            </h3>
            <ol className="space-y-3">
              {phaseMessages.map((message) => {
                const isLeader = message.sender === "leader";
                return (
                  <li
                    key={message.id}
                    className={`rounded-2xl px-4 py-3 ${
                      isLeader
                        ? "bg-zinc-100 dark:bg-zinc-800"
                        : "border border-zinc-200 dark:border-zinc-800"
                    }`}
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      {isLeader ? "Leader" : "Interviewer"}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-zinc-900 dark:text-zinc-100">
                      {message.content}
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>
        );
      })}
    </section>
  );
}
