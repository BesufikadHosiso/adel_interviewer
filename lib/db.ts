import type { PhaseNumber } from "@/lib/phases";

export type InterviewStatus = "active" | "done";

export type Interview = {
  id: string;
  phase: PhaseNumber;
  status: InterviewStatus;
};

export type StoredMessage = {
  id: number;
  sender: "ai" | "leader";
  content: string;
  phase: PhaseNumber;
};

export type AdminInterviewListItem = {
  id: string;
  phase: PhaseNumber;
  status: InterviewStatus;
  created_at: string;
  summary_at: string | null;
};

export type AdminInterviewDetail = AdminInterviewListItem & {
  summary: string | null;
};

const supabaseUrl = process.env.SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;

function requireConfig() {
  if (!supabaseUrl || !secretKey) {
    throw new Error("Supabase is not configured");
  }
  return { url: supabaseUrl, key: secretKey };
}

function authHeaders(extra: Record<string, string> = {}) {
  const { key } = requireConfig();
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    ...extra,
  };
}

export async function createInterview(): Promise<string> {
  const { url } = requireConfig();

  const response = await fetch(`${url}/rest/v1/interviews`, {
    method: "POST",
    headers: authHeaders({
      "Content-Type": "application/json",
      Prefer: "return=representation",
    }),
    body: "{}",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Could not create interview (${response.status})`);
  }

  const rows: { id: string }[] = await response.json();
  const id = rows[0]?.id;
  if (!id) {
    throw new Error("Could not create interview: empty response");
  }
  return id;
}

export async function deleteInterview(id: string): Promise<void> {
  const { url } = requireConfig();

  const response = await fetch(
    `${url}/rest/v1/interviews?id=eq.${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      headers: authHeaders(),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(`Could not delete interview (${response.status})`);
  }
}

export async function getInterview(id: string): Promise<Interview | null> {
  const { url } = requireConfig();

  const response = await fetch(
    `${url}/rest/v1/interviews?id=eq.${encodeURIComponent(id)}&select=id,phase,status`,
    { headers: authHeaders(), cache: "no-store" },
  );

  if (!response.ok) {
    throw new Error(`Could not load interview (${response.status})`);
  }

  const rows: Interview[] = await response.json();
  return rows[0] ?? null;
}

export async function listInterviews(): Promise<AdminInterviewListItem[]> {
  const { url } = requireConfig();

  const response = await fetch(
    `${url}/rest/v1/interviews?select=id,phase,status,created_at,summary_at&order=created_at.desc`,
    { headers: authHeaders(), cache: "no-store" },
  );

  if (!response.ok) {
    throw new Error(`Could not load interviews (${response.status})`);
  }

  return response.json();
}

export async function getAdminInterview(
  id: string,
): Promise<AdminInterviewDetail | null> {
  const { url } = requireConfig();

  const response = await fetch(
    `${url}/rest/v1/interviews?id=eq.${encodeURIComponent(id)}&select=id,phase,status,created_at,summary,summary_at`,
    { headers: authHeaders(), cache: "no-store" },
  );

  if (!response.ok) {
    throw new Error(`Could not load interview (${response.status})`);
  }

  const rows: AdminInterviewDetail[] = await response.json();
  return rows[0] ?? null;
}

export async function getFirstAnswers(
  interviewIds: string[],
): Promise<Record<string, string>> {
  if (interviewIds.length === 0) {
    return {};
  }

  const { url } = requireConfig();
  const ids = interviewIds.join(",");

  const response = await fetch(
    `${url}/rest/v1/messages?interview_id=in.(${ids})&sender=eq.leader&phase=eq.1&select=interview_id,content&order=id.asc`,
    { headers: authHeaders(), cache: "no-store" },
  );

  if (!response.ok) {
    throw new Error(`Could not load first answers (${response.status})`);
  }

  const rows: { interview_id: string; content: string }[] =
    await response.json();
  const answers: Record<string, string> = {};
  for (const row of rows) {
    if (!(row.interview_id in answers)) {
      answers[row.interview_id] = row.content;
    }
  }
  return answers;
}

export async function getMessages(
  interviewId: string,
): Promise<StoredMessage[]> {
  const { url } = requireConfig();

  const response = await fetch(
    `${url}/rest/v1/messages?interview_id=eq.${encodeURIComponent(interviewId)}&select=id,sender,content,phase&order=id.asc`,
    { headers: authHeaders(), cache: "no-store" },
  );

  if (!response.ok) {
    throw new Error(`Could not load messages (${response.status})`);
  }

  return response.json();
}

export async function addMessage(
  interviewId: string,
  phase: PhaseNumber,
  sender: "ai" | "leader",
  content: string,
): Promise<StoredMessage> {
  const { url } = requireConfig();

  const response = await fetch(`${url}/rest/v1/messages`, {
    method: "POST",
    headers: authHeaders({
      "Content-Type": "application/json",
      Prefer: "return=representation",
    }),
    body: JSON.stringify({
      interview_id: interviewId,
      phase,
      sender,
      content,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Could not save message (${response.status})`);
  }

  const rows: StoredMessage[] = await response.json();
  const message = rows[0];
  if (!message) {
    throw new Error("Could not save message: empty response");
  }
  return message;
}

export async function saveSummary(
  id: string,
  summary: string,
): Promise<{ summary: string; summaryAt: string }> {
  const { url } = requireConfig();
  const summaryAt = new Date().toISOString();

  const response = await fetch(
    `${url}/rest/v1/interviews?id=eq.${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      headers: authHeaders({
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      }),
      body: JSON.stringify({ summary, summary_at: summaryAt }),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(`Could not save summary (${response.status})`);
  }

  return { summary, summaryAt };
}

export async function updateInterview(
  id: string,
  patch: Partial<Pick<Interview, "phase" | "status">>,
): Promise<void> {
  const { url } = requireConfig();

  const response = await fetch(
    `${url}/rest/v1/interviews?id=eq.${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      headers: authHeaders({
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      }),
      body: JSON.stringify(patch),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(`Could not update interview (${response.status})`);
  }
}
