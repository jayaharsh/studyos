import Groq from 'groq-sdk';
import type { ChatCompletionTool, ChatCompletionMessageParam } from 'groq-sdk/resources/chat/completions';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const MODEL = 'llama-3.3-70b-versatile';

export type Tool = ChatCompletionTool;

/**
 * Send a multi-turn conversation to Groq with tool use.
 * Runs an agentic loop until the model stops calling tools.
 */
export async function chatWithTools(
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  systemPrompt: string,
  tools: Tool[],
  onToolCall: (name: string, args: Record<string, unknown>) => Promise<string>
): Promise<string> {
  if (!messages.length) throw new Error('No messages provided');

  const groqMessages: ChatCompletionMessageParam[] = [
    { role: 'system', content: systemPrompt },
    ...messages.map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
  ];

  // Agentic loop — keep going while the model calls tools
  while (true) {
    const response = await groq.chat.completions.create({
      model: MODEL,
      messages: groqMessages,
      tools,
      tool_choice: 'auto',
    });

    const msg = response.choices[0].message;

    if (!msg.tool_calls?.length) {
      return msg.content ?? '';
    }

    // Explicitly reconstruct the assistant message to avoid type mismatches
    groqMessages.push({
      role: 'assistant',
      content: msg.content ?? null,
      tool_calls: msg.tool_calls,
    });

    // Execute every tool call and add results
    for (const tc of msg.tool_calls) {
      const args = JSON.parse(tc.function.arguments) as Record<string, unknown>;
      const result = await onToolCall(tc.function.name, args);
      groqMessages.push({
        role: 'tool',
        content: result,
        tool_call_id: tc.id,
      });
    }
  }
}
