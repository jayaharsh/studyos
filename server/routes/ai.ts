import { Router, type Request, type Response } from 'express';
import { createClient } from '@supabase/supabase-js';
import type Anthropic from '@anthropic-ai/sdk';
import { anthropic, AI_MODEL } from '../lib/anthropic.js';
import { buildSystemPrompt, buildOnboardingSystemPrompt } from '../lib/systemPrompt.js';
import { tools } from '../lib/tools.js';

export const aiRouter = Router();

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// ── Tool executor ─────────────────────────────────────────────────────────────

async function executeTool(
  name: string,
  input: Record<string, unknown>,
  userId: string
): Promise<string> {
  switch (name) {
    case 'update_profile': {
      const allowed = ['name', 'grade', 'board', 'subjects', 'study_times', 'daily_goal'];
      const patch: Record<string, unknown> = {};
      for (const key of allowed) {
        if (input[key] !== undefined) patch[key] = input[key];
      }
      const { error } = await supabase.from('profiles').update(patch).eq('id', userId);
      if (error) return `Error updating profile: ${error.message}`;
      return `Updated profile: ${Object.keys(patch).join(', ')}.`;
    }

    case 'mark_chapters_done': {
      const ids = input.chapter_ids as string[];
      const { error } = await supabase
        .from('chapters')
        .update({ status: 'done' })
        .in('id', ids);
      if (error) return `Error marking chapters done: ${error.message}`;
      return `Marked ${ids.length} chapter(s) as done.`;
    }

    case 'add_study_session': {
      const { error } = await supabase.from('study_sessions').insert({
        user_id: userId,
        course_id: input.course_id ?? null,
        topic: input.topic,
        date: input.date,
        duration_minutes: input.duration_minutes,
        scheduled_time: input.scheduled_time ?? '',
        status: 'upcoming',
      });
      if (error) return `Error adding session: ${error.message}`;
      return `Added study session: "${input.topic}" on ${input.date} for ${input.duration_minutes} min.`;
    }

    case 'log_assessment': {
      const { error } = await supabase.from('assessments').insert({
        user_id: userId,
        course_id: input.course_id ?? null,
        name: input.name,
        scored: input.scored,
        total: input.total,
        topics_tested: input.topics_tested ?? [],
        date: input.date ?? new Date().toISOString().split('T')[0],
      });
      if (error) return `Error logging assessment: ${error.message}`;
      return `Logged "${input.name}": ${input.scored}/${input.total}.`;
    }

    case 'complete_onboarding': {
      const { error } = await supabase
        .from('profiles')
        .update({ onboarding_complete: true })
        .eq('id', userId);
      if (error) return `Error completing onboarding: ${error.message}`;
      return 'Onboarding marked complete.';
    }

    default:
      return `Unknown tool: ${name}`;
  }
}

// ── POST /api/ai/chat ─────────────────────────────────────────────────────────

aiRouter.post('/chat', async (req: Request, res: Response): Promise<void> => {
  const { messages, userId, isOnboarding } = req.body as {
    messages: Anthropic.MessageParam[];
    userId: string;
    isOnboarding?: boolean;
  };

  if (!messages?.length || !userId) {
    res.status(400).json({ error: 'messages and userId are required' });
    return;
  }

  try {
    const systemPrompt = isOnboarding
      ? buildOnboardingSystemPrompt()
      : await buildSystemPrompt(userId);
    let currentMessages: Anthropic.MessageParam[] = [...messages];

    // Agentic loop — keep running until the model stops calling tools
    while (true) {
      const response = await anthropic.messages.create({
        model: AI_MODEL,
        max_tokens: 1024,
        system: systemPrompt,
        tools,
        messages: currentMessages,
      });

      if (response.stop_reason !== 'tool_use') {
        const text = response.content
          .filter((b): b is Anthropic.TextBlock => b.type === 'text')
          .map((b) => b.text)
          .join('');
        res.json({ message: text });
        return;
      }

      // Execute every tool call in this turn
      const toolBlocks = response.content.filter(
        (b): b is Anthropic.ToolUseBlock => b.type === 'tool_use'
      );

      const toolResults: Anthropic.ToolResultBlockParam[] = await Promise.all(
        toolBlocks.map(async (t) => ({
          type: 'tool_result' as const,
          tool_use_id: t.id,
          content: await executeTool(t.name, t.input as Record<string, unknown>, userId),
        }))
      );

      currentMessages = [
        ...currentMessages,
        { role: 'assistant', content: response.content },
        { role: 'user', content: toolResults },
      ];
    }
  } catch (err) {
    console.error('[ai/chat]', err);
    res.status(500).json({ error: 'AI request failed' });
  }
});
