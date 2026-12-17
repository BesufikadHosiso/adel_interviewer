import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getFollowUp } from "@/lib/ai";
import type { AiReply } from "@/lib/ai";
import { addMessage, getInterview, getMessages, updateInterview } from "@/lib/db";
import { PHASES, type PhaseNumber } from "@/lib/phases";
import { formatHistory } from "@/lib/prompt";
import { rateLimit } from "@/lib/ratelimit";
import { INTERVIEW_COOKIE, readInterviewToken } from "@/lib/session";

const MAX_ANSWER_LENGTH = 1000;
const MAX_FOLLOW_UPS = 3;
const ANSWER_LIMIT = 20;
const ANSWER_WINDOW_MS = 60_000;

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const interviewId = readInterviewToken(
    cookieStore.get(INTERVIEW_COOKIE)?.value,
  );

  if (!interviewId) {
    return NextResponse.json(
      { error: "Your session has ended. Please start again." },
      { status: 401 },
    );
  }

  const limit = rateLimit(
    `answer:${interviewId}`,
    ANSWER_LIMIT,
    ANSWER_WINDOW_MS,
  );
  if (!limit.ok) {
    return NextResponse.json(
      { error: "You are sending answers too fast. Please wait a moment." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const answer =
    typeof body === "object" &&
    body !== null &&
    "answer" in body &&
    typeof body.answer === "string"
      ? body.answer.trim()
      : "";

  if (!answer || answer.length > MAX_ANSWER_LENGTH) {
    return NextResponse.json(
      { error: "Please write an answer of 1,000 characters or fewer." },
      { status: 400 },
    );
  }

  try {
    const interview = await getInterview(interviewId);

    if (!interview) {
      return NextResponse.json(
        { error: "Your session has ended. Please start again." },
        { status: 401 },
      );
    }

    if (interview.status === "done") {
      return NextResponse.json(
        { error: "This interview is already finished." },
        { status: 409 },
      );
    }

    const phase = interview.phase;
    const leaderMessage = await addMessage(
      interviewId,
      phase,
      "leader",
      answer,
    );

    const history = await getMessages(interviewId);
    const aiMessagesThisPhase = history.filter(
      (message) => message.phase === phase && message.sender === "ai",
    ).length;
    const followUps = Math.max(0, aiMessagesThisPhase - 1);

    let reply: AiReply | null = null;
    if (followUps < MAX_FOLLOW_UPS) {
      reply = await getFollowUp({
        phase,
        phaseGoal: PHASES[phase - 1].goal,
        history: formatHistory(history),
      });
    }

    if (!reply || reply.phaseDone) {
      if (phase < 3) {
        const nextPhase = (phase + 1) as PhaseNumber;
        const aiMessage = await addMessage(
          interviewId,
          nextPhase,
          "ai",
          PHASES[nextPhase - 1].openingQuestion,
        );
        await updateInterview(interviewId, { phase: nextPhase });

        return NextResponse.json({
          phase: nextPhase,
          done: false,
          messages: [leaderMessage, aiMessage],
        });
      }

      const closingMessage = await addMessage(
        interviewId,
        phase,
        "ai",
        "Thank you. That's all the questions for now.",
      );
      await updateInterview(interviewId, { status: "done" });

      return NextResponse.json({
        phase,
        done: true,
        messages: [leaderMessage, closingMessage],
      });
    }

    const aiMessage = await addMessage(
      interviewId,
      phase,
      "ai",
      reply.question,
    );

    return NextResponse.json({
      phase,
      done: false,
      messages: [leaderMessage, aiMessage],
    });
  } catch {
    return NextResponse.json(
      { error: "Could not save your answer. Please try again." },
      { status: 500 },
    );
  }
}
