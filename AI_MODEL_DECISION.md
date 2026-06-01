# AI Model Decision — StudyOS

> This document explains the current AI model choice and how to implement it.
> Read this alongside PROJECT.md before building any AI-related features.

---

## Current Decision

**Primary AI model: Google Gemini 1.5 Flash**

This is the model used for ALL AI features during development and initial launch.
Do not use Anthropic Claude or any other model until explicitly instructed.

---

## Why Gemini Flash

- Free tier sufficient for solo testing (15 RPM, 1M tokens/day)
- Supports function calling natively — required for AI tool use
- Handles long context windows — required for student system prompt
- Cost at scale: ~$0.075 input / $0.30 output per 1M tokens
- Roughly ₹0.005 per student interaction — sustainable margin at ₹199/month Pro

---

## API Key Setup

Get your free API key at: https://aistudio.google.com

Add to server/.env:
```
GEMINI_API_KEY=your_key_here
AI_PROVIDER=gemini
```

---

## How to Call Gemini Flash

Install the SDK in the server:
```
npm install @google/generative-ai
```

Basic implementation in server/lib/ai.ts:

```typescript
import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

const model = genAI.getGenerativeModel({
  model: 'gemini-1.5-flash',
})

export async function chat(
  messages: { role: 'user' | 'model'; parts: string }[],
  systemPrompt: string
): Promise<string> {
  const chat = model.startChat({
    history: messages.slice(0, -1),
    systemInstruction: systemPrompt,
  })

  const lastMessage = messages[messages.length - 1].parts
  const result = await chat.sendMessage(lastMessage)
  return result.response.text()
}
```

---

## Function Calling with Gemini Flash

Gemini uses a different function calling syntax than Anthropic.
Here is the correct implementation for StudyOS tools:

```typescript
import { GoogleGenerativeAI, FunctionDeclaration } from '@google/generative-ai'

const tools: FunctionDeclaration[] = [
  {
    name: 'add_exam',
    description: 'Add an upcoming exam to the student plan and reshuffle sessions',
    parameters: {
      type: 'object',
      properties: {
        subject:  { type: 'string', description: 'Subject name' },
        date:     { type: 'string', description: 'Exam date in YYYY-MM-DD format' },
        topics:   { type: 'array', items: { type: 'string' }, description: 'Topics covered in exam' },
      },
      required: ['subject', 'date'],
    },
  },
  {
    name: 'log_assessment',
    description: 'Log a test result and trigger a diagnostic analysis',
    parameters: {
      type: 'object',
      properties: {
        subject:       { type: 'string' },
        name:          { type: 'string', description: 'Test name e.g. Unit Test 2' },
        scored:        { type: 'number', description: 'Marks scored' },
        total:         { type: 'number', description: 'Total marks' },
        topics_tested: { type: 'array', items: { type: 'string' } },
      },
      required: ['subject', 'name', 'scored', 'total'],
    },
  },
  {
    name: 'reshuffle_plan',
    description: 'Regenerate the student study plan based on current priorities',
    parameters: {
      type: 'object',
      properties: {
        reason: { type: 'string', description: 'Why the plan is being reshuffled' },
      },
      required: ['reason'],
    },
  },
  {
    name: 'mark_chapters_done',
    description: 'Mark one or more chapters as completed for a subject',
    parameters: {
      type: 'object',
      properties: {
        subject:         { type: 'string' },
        chapter_numbers: { type: 'array', items: { type: 'number' } },
      },
      required: ['subject', 'chapter_numbers'],
    },
  },
  {
    name: 'mark_topics_covered',
    description: 'Mark specific topics as covered within a chapter',
    parameters: {
      type: 'object',
      properties: {
        course_id:  { type: 'string' },
        chapter_id: { type: 'string' },
        topics:     { type: 'array', items: { type: 'string' } },
      },
      required: ['course_id', 'chapter_id', 'topics'],
    },
  },
  {
    name: 'set_grade',
    description: 'Set the student grade during onboarding',
    parameters: {
      type: 'object',
      properties: {
        grade: { type: 'string', description: 'Grade number e.g. 11 or C1 for college' },
      },
      required: ['grade'],
    },
  },
  {
    name: 'set_board',
    description: 'Set the student board during onboarding',
    parameters: {
      type: 'object',
      properties: {
        board: { type: 'string', description: 'CBSE, ICSE, State, or College' },
        state: { type: 'string', description: 'State name if board is State' },
      },
      required: ['board'],
    },
  },
  {
    name: 'set_subjects',
    description: 'Set the student subject list during onboarding',
    parameters: {
      type: 'object',
      properties: {
        subjects: { type: 'array', items: { type: 'string' } },
      },
      required: ['subjects'],
    },
  },
  {
    name: 'set_textbook',
    description: 'Set the textbook for a specific subject during onboarding',
    parameters: {
      type: 'object',
      properties: {
        subject:  { type: 'string' },
        textbook: { type: 'string', description: 'e.g. NCERT, RD Sharma, Selina' },
      },
      required: ['subject', 'textbook'],
    },
  },
]

export async function chatWithTools(
  messages: { role: 'user' | 'model'; parts: string }[],
  systemPrompt: string
) {
  const modelWithTools = genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    tools: [{ functionDeclarations: tools }],
  })

  const chat = modelWithTools.startChat({
    history: messages.slice(0, -1),
    systemInstruction: systemPrompt,
  })

  const lastMessage = messages[messages.length - 1].parts
  const result = await chat.sendMessage(lastMessage)
  const response = result.response

  // Check if Gemini wants to call a function
  const functionCall = response.functionCalls()?.[0]
  if (functionCall) {
    return {
      type: 'tool_call',
      name: functionCall.name,
      args: functionCall.args,
    }
  }

  return {
    type: 'text',
    content: response.text(),
  }
}
```

---

## Server Route Implementation

In server/routes/ai.ts:

```typescript
import express from 'express'
import { chatWithTools } from '../lib/ai'
import { buildSystemPrompt } from '../lib/systemPrompt'
import { executeTool } from '../lib/tools'
import { createClient } from '@supabase/supabase-js'

const router = express.Router()

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

router.post('/chat', async (req, res) => {
  try {
    const { messages, userId } = req.body

    // Fetch live student context from Supabase
    const studentContext = await fetchStudentContext(userId, supabase)

    // Build dynamic system prompt from real data
    const systemPrompt = buildSystemPrompt(studentContext)

    // Call Gemini Flash with tools
    const result = await chatWithTools(messages, systemPrompt)

    // If AI called a tool, execute it against Supabase
    if (result.type === 'tool_call') {
      const toolResult = await executeTool(
        result.name,
        result.args,
        userId,
        supabase
      )

      // Send tool result back to Gemini for final response
      // (multi-turn tool use pattern)
      const finalResponse = await chatWithTools(
        [
          ...messages,
          { role: 'model', parts: JSON.stringify(result) },
          { role: 'user', parts: JSON.stringify({ tool_result: toolResult }) },
        ],
        systemPrompt
      )

      return res.json({
        response: finalResponse.content,
        toolExecuted: result.name,
        toolResult,
      })
    }

    res.json({ response: result.content })

  } catch (error) {
    console.error('AI chat error:', error)
    res.status(500).json({ error: 'AI service unavailable' })
  }
})

export default router
```

---

## Future Model Upgrade Path

When ready to upgrade specific tasks to better models,
change only the getModel() function. Nothing else changes.

```typescript
// Future tiered model strategy (do NOT implement yet)
// Only upgrade when Gemini Flash proves insufficient
// for a specific task during real user testing

function getModel(task: AITask): string {
  return {
    chat:        'gemini-1.5-flash',      // keep cheap
    onboarding:  'gemini-1.5-flash',      // upgrade to haiku if parsing fails
    diagnostic:  'gemini-1.5-flash',      // upgrade to haiku if quality too low
    extraction:  'gemini-1.5-flash',      // keep cheap
  }[task]
}
```

Do not introduce Anthropic or any other provider
until Gemini Flash is proven insufficient for a
specific use case through real testing evidence.

---

## Key Rules for Claude Code

1. Use ONLY Gemini 1.5 Flash for all AI calls
2. Install @google/generative-ai on the server
3. Never call Gemini from the frontend — always proxy through Express
4. Handle both text responses and function calls from Gemini
5. The model string is always 'gemini-1.5-flash' — no other models
6. GEMINI_API_KEY lives in server/.env only — never in frontend .env

---

*Last updated: May 2026*
*Decision: Gemini Flash for testing and initial launch*
*Review trigger: when real user testing shows quality issues*
