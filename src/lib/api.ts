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
  if (res.status === 429) throw new ChatError('RATE_LIMITED', 'Rate limited');
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string; detail?: string };
    throw new ChatError('SERVER', body.detail ?? body.error ?? `Server error: ${res.status}`);
  }
  const data = (await res.json()) as { message: string };
  return data.message;
}
