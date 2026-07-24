const SERVER_URL = import.meta.env.VITE_SERVER_URL ?? 'http://localhost:3001';

export class ChatError extends Error {
  constructor(public readonly code: 'NETWORK' | 'RATE_LIMITED' | 'SERVER', message: string) {
    super(message);
  }
}

export async function sendChat(
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  userId: string,
  isOnboarding = false
): Promise<string> {
  let res: Response;
  try {
    res = await fetch(`${SERVER_URL}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, userId, isOnboarding }),
    });
  } catch {
    throw new ChatError('NETWORK', 'Cannot reach the server');
  }
  if (res.status === 429) {
    // The server explains which quota was hit and when it resets — surface that
    // rather than a generic string.
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new ChatError('RATE_LIMITED', body.error ?? 'Rate limited');
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string; detail?: string };
    throw new ChatError('SERVER', body.detail ?? body.error ?? `Server error: ${res.status}`);
  }
  const data = (await res.json()) as { message: string };
  return data.message;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      // result is a data URL "data:application/pdf;base64,XXXX" — strip the prefix
      const result = reader.result as string;
      resolve(result.split(',')[1] ?? '');
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

/**
 * Get a short-lived signed URL to open a stored PDF.
 */
export async function getDocumentUrl(path: string, userId: string): Promise<string> {
  const res = await fetch(`${SERVER_URL}/api/ai/document-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path, userId }),
  });
  if (!res.ok) throw new Error(`Could not open document (${res.status})`);
  const data = (await res.json()) as { url: string };
  return data.url;
}

/**
 * Upload a chapter PDF for analysis. Returns the AI's chat reply.
 */
export async function sendPdf(file: File, userId: string): Promise<string> {
  const fileBase64 = await fileToBase64(file);
  let res: Response;
  try {
    res = await fetch(`${SERVER_URL}/api/ai/analyze-pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileBase64, filename: file.name, userId }),
    });
  } catch {
    throw new ChatError('NETWORK', 'Cannot reach the server');
  }
  if (res.status === 429) {
    // The server explains which quota was hit and when it resets — surface that
    // rather than a generic string.
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new ChatError('RATE_LIMITED', body.error ?? 'Rate limited');
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string; detail?: string };
    throw new ChatError('SERVER', body.detail ?? body.error ?? `Server error: ${res.status}`);
  }
  const data = (await res.json()) as { message: string };
  return data.message;
}

// ── Quiz types ────────────────────────────────────────────────────────────────

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  topic: string;
}

export interface GenerateQuizResponse {
  chapterName: string;
  questions: QuizQuestion[];
}

export interface GradeQuizPayload {
  courseId: string | null;
  chapterId: string;
  chapterName: string;
  questions: Array<{ id: string; topic: string; correctIndex: number }>;
  studentAnswers: number[];
}

export interface GradeQuizResponse {
  scored: number;
  total: number;
  weakTopics: string[];
  feedback: string;
}

// ── Quiz API calls ────────────────────────────────────────────────────────────

export async function generateQuiz(
  chapterId: string,
  userId: string
): Promise<GenerateQuizResponse> {
  const res = await fetch(`${SERVER_URL}/api/ai/generate-quiz`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chapterId, userId }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `Server error: ${res.status}`);
  }
  return res.json() as Promise<GenerateQuizResponse>;
}

export async function gradeQuiz(
  payload: GradeQuizPayload,
  userId: string
): Promise<GradeQuizResponse> {
  const res = await fetch(`${SERVER_URL}/api/ai/grade-quiz`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, userId }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `Server error: ${res.status}`);
  }
  return res.json() as Promise<GradeQuizResponse>;
}
