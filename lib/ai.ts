import type { PhaseNumber } from "@/lib/phases";
import { buildInterviewerPrompt, buildSummaryPrompt } from "@/lib/prompt";

export type AiReply = {
  question: string;
  phaseDone: boolean;
};

type AskInput = {
  phase: PhaseNumber;
  phaseGoal: string;
  history: string;
};

const MAX_QUESTION_LENGTH = 300;
const TIMEOUT_MS = 20_000;
const MAX_SUMMARY_LENGTH = 4000;
const SUMMARY_TIMEOUT_MS = 30_000;

function readConfig() {
  const baseUrl = process.env.AI_BASE_URL;
  const apiKey = process.env.AI_API_KEY;
  const model = process.env.AI_MODEL;

  if (!baseUrl || !apiKey || !model) {
    throw new Error("AI is not configured");
  }

  return { baseUrl: baseUrl.replace(/\/+$/, ""), apiKey, model };
}

function readContent(data: unknown): unknown {
  if (typeof data !== "object" || data === null || !("choices" in data)) {
    return null;
  }

  const choices = data.choices;
  if (!Array.isArray(choices) || choices.length === 0) {
    return null;
  }

  const first = choices[0];
  if (typeof first !== "object" || first === null || !("message" in first)) {
    return null;
  }

  const message = first.message;
  if (typeof message !== "object" || message === null || !("content" in message)) {
    return null;
  }

  return message.content;
}

function parseReply(content: unknown): AiReply | null {
  if (typeof content !== "string") {
    return null;
  }

  const cleaned = content
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  const candidates = [cleaned];
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start !== -1 && end > start) {
    candidates.push(cleaned.slice(start, end + 1));
  }

  for (const candidate of candidates) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(candidate);
    } catch {
      continue;
    }

    if (typeof parsed !== "object" || parsed === null) {
      continue;
    }

    const question =
      "question" in parsed && typeof parsed.question === "string"
        ? parsed.question.trim()
        : "";
    const phaseDone =
      "phase_done" in parsed && typeof parsed.phase_done === "boolean"
        ? parsed.phase_done
        : null;

    if (phaseDone === null) {
      continue;
    }

    if (!phaseDone && (!question || question.length > MAX_QUESTION_LENGTH)) {
      continue;
    }

    return { question: phaseDone ? "" : question, phaseDone };
  }

  return null;
}

async function askOnce({ phase, phaseGoal, history }: AskInput): Promise<AiReply | null> {
  const { baseUrl, apiKey, model } = readConfig();

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      max_tokens: 300,
      messages: [
        {
          role: "system",
          content: buildInterviewerPrompt({ phase, phaseGoal, history }),
        },
        { role: "user", content: "Ask the next question now. Return only JSON." },
      ],
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  const data: unknown = await response.json();
  return parseReply(readContent(data));
}

/**
 * Ask the AI for one follow-up question.
 * Tries once, retries once, then falls back to a simple prompt.
 */
export async function getFollowUp(input: AskInput): Promise<AiReply> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const reply = await askOnce(input);
      if (reply) {
        return reply;
      }
    } catch {
      // Retry once, then use the fallback below.
    }
  }

  return { question: "Can you give me an example?", phaseDone: false };
}

async function summarizeOnce(history: string): Promise<string | null> {
  const { baseUrl, apiKey, model } = readConfig();

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      max_tokens: 500,
      messages: [
        { role: "system", content: buildSummaryPrompt(history) },
        { role: "user", content: "Summarize the interview now." },
      ],
    }),
    signal: AbortSignal.timeout(SUMMARY_TIMEOUT_MS),
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  const data: unknown = await response.json();
  const content = readContent(data);
  if (typeof content !== "string") {
    return null;
  }

  const summary = content.trim();
  if (!summary) {
    return null;
  }
  return summary.slice(0, MAX_SUMMARY_LENGTH);
}

/** Summarize the interview. Tries once, retries once, then returns null. */
export async function summarizeInterview(
  history: string,
): Promise<string | null> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const summary = await summarizeOnce(history);
      if (summary) {
        return summary;
      }
    } catch {
      // Retry once, then report failure.
    }
  }

  return null;
}
