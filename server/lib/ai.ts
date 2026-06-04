import Groq from 'groq-sdk';
import type { ChatCompletionTool, ChatCompletionMessageParam } from 'groq-sdk/resources/chat/completions';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const MODEL = 'llama-3.3-70b-versatile';

export type Tool = ChatCompletionTool;

// ── Chapter analysis from extracted PDF text ──────────────────────────────────

export interface ChapterAnalysis {
  subject: string;        // e.g. "Physics"
  chapter_name: string;   // e.g. "Electric Charges and Fields"
  topics: string[];       // key topics covered
  estimated_hours: number; // realistic hours to master the chapter
  summary: string;        // 1-2 sentence plain summary
}

/**
 * Analyze extracted chapter text and return structured metadata via JSON mode.
 * Text is truncated to keep within token limits — the opening of a chapter
 * is enough to classify subject, topics, and size.
 */
export async function analyzeChapterText(text: string, pageCount: number): Promise<ChapterAnalysis> {
  const truncated = text.slice(0, 24_000);

  const response = await groq.chat.completions.create({
    model: MODEL,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content:
          'You are an academic content analyst. Given the text of a textbook chapter, ' +
          'return ONLY a JSON object with these exact keys: ' +
          'subject (string), chapter_name (string), topics (array of strings, the key topics), ' +
          'estimated_hours (number — realistic hours for a student to fully understand and practice this chapter), ' +
          'summary (string, 1-2 sentences). Base estimated_hours on the depth and length of the content.',
      },
      {
        role: 'user',
        content: `This chapter is ${pageCount} pages long. Here is the text:\n\n${truncated}`,
      },
    ],
  });

  const raw = response.choices[0].message.content ?? '{}';
  const parsed = JSON.parse(raw) as Partial<ChapterAnalysis>;

  return {
    subject: parsed.subject ?? 'General',
    chapter_name: parsed.chapter_name ?? 'Untitled Chapter',
    topics: Array.isArray(parsed.topics) ? parsed.topics : [],
    estimated_hours: typeof parsed.estimated_hours === 'number' ? parsed.estimated_hours : 4,
    summary: parsed.summary ?? '',
  };
}

// ── Onboarding profile extraction (deterministic, not tool-dependent) ─────────

export interface OnboardingProfile {
  grade: string | null;
  board: string | null;
  subjects: string[];
  name: string | null;
}

/**
 * Extract the student profile straight from the onboarding conversation text.
 * This does NOT rely on the model calling update_profile — it reads what the
 * student actually said, so onboarding completes reliably.
 */
export async function extractOnboardingProfile(conversation: string): Promise<OnboardingProfile> {
  const response = await groq.chat.completions.create({
    model: MODEL,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content:
          'Extract the student profile from this onboarding conversation. ' +
          'Return ONLY a JSON object with these exact keys: ' +
          'grade (string or null), board (string or null — e.g. CBSE, ICSE, State, College), ' +
          'subjects (array of strings, [] if none stated), name (string or null). ' +
          'Only include values the student has actually stated. Use null/[] for anything not yet given.',
      },
      { role: 'user', content: conversation },
    ],
  });

  const raw = response.choices[0].message.content ?? '{}';
  let parsed: Partial<OnboardingProfile> = {};
  try {
    parsed = JSON.parse(raw) as Partial<OnboardingProfile>;
  } catch {
    parsed = {};
  }

  return {
    grade: parsed.grade ?? null,
    board: parsed.board ?? null,
    subjects: Array.isArray(parsed.subjects) ? parsed.subjects : [],
    name: parsed.name ?? null,
  };
}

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

  // Agentic loop — capped so the model can't loop forever on tool calls.
  // On the final round we disable tools to force a plain text answer.
  const MAX_ROUNDS = 6;
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const response = await groq.chat.completions.create({
      model: MODEL,
      messages: groqMessages,
      tools,
      tool_choice: round === MAX_ROUNDS - 1 ? 'none' : 'auto',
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
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(tc.function.arguments || '{}') as Record<string, unknown>;
      } catch {
        args = {};
      }
      const result = await onToolCall(tc.function.name, args);
      groqMessages.push({
        role: 'tool',
        content: result,
        tool_call_id: tc.id,
      });
    }
  }

  // Safety net — shouldn't reach here since the last round forces text
  return "Done — I've updated everything. What would you like to do next?";
}
