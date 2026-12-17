import { PHASES, type PhaseNumber } from "@/lib/phases";

type PhaseProgressProps = {
  phase: PhaseNumber;
};

export default function PhaseProgress({ phase }: PhaseProgressProps) {
  const current = PHASES[phase - 1];

  return (
    <div>
      <div className="flex gap-1.5" aria-hidden="true">
        {PHASES.map((item) => (
          <span
            key={item.number}
            className={`h-1.5 flex-1 rounded-full ${
              item.number <= phase
                ? "bg-zinc-900 dark:bg-zinc-100"
                : "bg-zinc-200 dark:bg-zinc-800"
            }`}
          />
        ))}
      </div>
      <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
        Phase {phase} of {PHASES.length} · {current.name}
      </p>
    </div>
  );
}
