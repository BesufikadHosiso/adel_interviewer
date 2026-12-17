import { createHmac, timingSafeEqual } from "node:crypto";

export const INTERVIEW_COOKIE = "interview";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getSecret(): string {
  const secret = process.env.COOKIE_SECRET;
  if (!secret) {
    throw new Error("COOKIE_SECRET is not set");
  }
  return secret;
}

function sign(value: string): string {
  return createHmac("sha256", getSecret()).update(value).digest("base64url");
}

/** Returns "<interviewId>.<signature>" for the cookie value. */
export function createInterviewToken(interviewId: string): string {
  return `${interviewId}.${sign(interviewId)}`;
}

/** Returns the interview id if the token is intact, otherwise null. */
export function readInterviewToken(token: string | undefined): string | null {
  if (!token) {
    return null;
  }

  const separator = token.lastIndexOf(".");
  if (separator < 1) {
    return null;
  }

  const interviewId = token.slice(0, separator);
  const signature = token.slice(separator + 1);

  if (!UUID_PATTERN.test(interviewId)) {
    return null;
  }

  const expected = sign(interviewId);
  const given = Buffer.from(signature);
  const wanted = Buffer.from(expected);

  if (given.length !== wanted.length) {
    return null;
  }

  return timingSafeEqual(given, wanted) ? interviewId : null;
}
