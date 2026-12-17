import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { addMessage, createInterview, deleteInterview } from "@/lib/db";
import { PHASES } from "@/lib/phases";
import { createInterviewToken, INTERVIEW_COOKIE } from "@/lib/session";
import { getClientIp, rateLimit } from "@/lib/ratelimit";

const START_LIMIT = 5;
const START_WINDOW_MS = 60_000;

function codesMatch(input: string, expected: string): boolean {
  const given = Buffer.from(input);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length) {
    return false;
  }
  return timingSafeEqual(given, wanted);
}

export async function POST(request: Request) {
  const limit = rateLimit(
    `start:${getClientIp(request)}`,
    START_LIMIT,
    START_WINDOW_MS,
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

  const expectedCode = process.env.ACCESS_CODE;
  if (!expectedCode) {
    return NextResponse.json(
      { error: "Server is not configured." },
      { status: 500 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const code =
    typeof body === "object" &&
    body !== null &&
    "code" in body &&
    typeof body.code === "string"
      ? body.code.trim()
      : "";

  if (!code || code.length > 100) {
    return NextResponse.json(
      { error: "Please enter your access code." },
      { status: 401 },
    );
  }

  if (!codesMatch(code, expectedCode)) {
    return NextResponse.json(
      { error: "That access code is not correct." },
      { status: 401 },
    );
  }

  try {
    const interviewId = await createInterview();

    try {
      await addMessage(
        interviewId,
        PHASES[0].number,
        "ai",
        PHASES[0].openingQuestion,
      );
    } catch (error) {
      await deleteInterview(interviewId).catch(() => {});
      throw error;
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.set(INTERVIEW_COOKIE, createInterviewToken(interviewId), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 2,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Could not start the interview. Please try again." },
      { status: 500 },
    );
  }
}
