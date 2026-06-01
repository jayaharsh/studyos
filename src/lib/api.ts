const SERVER_URL = import.meta.env.VITE_SERVER_URL ?? 'http://localhost:3001';

export async function sendChat(
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  userId: string,
  isOnboarding = false
): Promise<string> {
  const res = await fetch(`${SERVER_URL}/api/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, userId, isOnboarding }),
  });
  if (!res.ok) throw new Error(`Server error: ${res.status}`);
  const data = (await res.json()) as { message: string };
  return data.message;
}
