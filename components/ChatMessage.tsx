type ChatMessageProps = {
  sender: "ai" | "leader";
  content: string;
};

export default function ChatMessage({ sender, content }: ChatMessageProps) {
  const isAi = sender === "ai";

  return (
    <div className={`flex ${isAi ? "justify-start" : "justify-end"}`}>
      <div
        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${
          isAi
            ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
            : "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
        }`}
      >
        <span className="sr-only">{isAi ? "Interviewer: " : "You: "}</span>
        {content}
      </div>
    </div>
  );
}
