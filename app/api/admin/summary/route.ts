import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin";
import { summarizeInterview } from "@/lib/ai";
import { getAdminInterview, getMessages, saveSummary } from "@/lib/db";
import { formatHistory } from "@/lib/prompt";
import { getClientIp, rateLimit } from "@/lib/ratelimit";
import { isUuid } from "@/lib/validation";

const SUMMARY_LIMIT = 10;
const SUMMARY_WINDOW_MS = 60_000;

export async function POST(request: Request) {
  const denied = await requireAdminApi();
  if (denied) {
    return denied;
  }

  const limit = rateLimit(
    `admin-summary:${getClientIp(request)}`,
    SUMMARY_LIMIT,
    SUMMARY_WINDOW_MS,
  );
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many tries. Please wait a minute and try again." },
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

  const id =
    typeof body === "object" &&
    body !== null &&
    "id" in body &&
    typeof body.id === "string"
      ? body.id
      : "";

  if (!isUuid(id)) {
    return NextResponse.json(
      { error: "Invalid interview id." },
      { status: 400 },
    );
  }

  try {
    const interview = await getAdminInterview(id);
    if (!interview) {
      return NextResponse.json(
        { error: "Interview not found." },
        { status: 404 },
      );
    }

    if (interview.status !== "done") {
      return NextResponse.json(
        { error: "Finish the interview before summarizing." },
        { status: 409 },
      );
    }

    const messages = await getMessages(id);
    const summary = await summarizeInterview(formatHistory(messages));
    if (!summary) {
      return NextResponse.json(
        { error: "Could not create the summary. Please try again." },
        { status: 502 },
      );
    }

    const saved = await saveSummary(id, summary);
    return NextResponse.json(saved);
  } catch {
    return NextResponse.json(
      { error: "Could not save the summary. Please try again." },
      { status: 500 },
    );
  }
}
