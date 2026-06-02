import { GoogleGenerativeAI, type FunctionDeclaration, type Content, type Part } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

const MODEL = 'gemini-2.0-flash';

/**
 * Send a multi-turn conversation to Gemini Flash with tool use.
 * Runs an agentic loop until the model stops calling functions.
 *
 * @param messages   Conversation history in frontend format (role: user | assistant)
 * @param systemPrompt  Dynamically built system prompt for this student
 * @param tools      Gemini FunctionDeclaration[] for tool use
 * @param onToolCall Callback that executes a tool and returns the result string
 */
export async function chatWithTools(
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  systemPrompt: string,
  tools: FunctionDeclaration[],
  onToolCall: (name: string, args: Record<string, unknown>) => Promise<string>
): Promise<string> {
  if (!messages.length) throw new Error('No messages provided');

  // Convert to Gemini Content format (role: 'user' | 'model').
  // Gemini requires history to start with a 'user' turn — strip any leading
  // assistant messages (e.g. our hardcoded opening greeting) before sending.
  const rawHistory = messages.slice(0, -1);
  const firstUserIdx = rawHistory.findIndex((m) => m.role === 'user');
  const history: Content[] = (firstUserIdx >= 0 ? rawHistory.slice(firstUserIdx) : []).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const lastMessage = messages[messages.length - 1].content;

  const model = genAI.getGenerativeModel({
    model: MODEL,
    systemInstruction: systemPrompt,
    tools: [{ functionDeclarations: tools }],
  });

  const chat = model.startChat({ history });
  let result = await chat.sendMessage(lastMessage);

  // Agentic loop — keep going while the model calls tools
  while (true) {
    const functionCalls = result.response.functionCalls();
    if (!functionCalls?.length) break;

    const toolResponses: Part[] = await Promise.all(
      functionCalls.map(async (fc) => ({
        functionResponse: {
          name: fc.name,
          response: {
            result: await onToolCall(fc.name, fc.args as Record<string, unknown>),
          },
        },
      }))
    );

    result = await chat.sendMessage(toolResponses);
  }

  return result.response.text();
}
