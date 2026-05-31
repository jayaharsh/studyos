import type Anthropic from '@anthropic-ai/sdk';

export const tools: Anthropic.Tool[] = [
  {
    name: 'update_profile',
    description:
      'Update the student profile — name, grade, board, subjects, study times, or daily goal. Call this whenever the student shares any of this information.',
    input_schema: {
      type: 'object' as const,
      properties: {
        name: { type: 'string' },
        grade: { type: 'string' },
        board: { type: 'string' },
        subjects: { type: 'array', items: { type: 'string' } },
        study_times: { type: 'array', items: { type: 'string' } },
        daily_goal: { type: 'string' },
      },
    },
  },
  {
    name: 'mark_chapters_done',
    description:
      'Mark one or more chapters as completed. Use chapter IDs from the student context.',
    input_schema: {
      type: 'object' as const,
      properties: {
        chapter_ids: {
          type: 'array',
          items: { type: 'string' },
          description: 'UUIDs of chapters to mark as done',
        },
      },
      required: ['chapter_ids'],
    },
  },
  {
    name: 'add_study_session',
    description: 'Add a study session to the student plan.',
    input_schema: {
      type: 'object' as const,
      properties: {
        course_id: { type: 'string' },
        topic: { type: 'string', description: 'What the session covers' },
        date: { type: 'string', description: 'ISO date YYYY-MM-DD' },
        duration_minutes: { type: 'number' },
        scheduled_time: { type: 'string', description: 'e.g. "7:00 PM"' },
      },
      required: ['topic', 'date', 'duration_minutes'],
    },
  },
  {
    name: 'log_assessment',
    description:
      'Log a test or exam result. Call this when the student tells you their score.',
    input_schema: {
      type: 'object' as const,
      properties: {
        course_id: { type: 'string' },
        name: { type: 'string', description: 'e.g. "Unit Test 2 — Electrostatics"' },
        scored: { type: 'number' },
        total: { type: 'number' },
        topics_tested: { type: 'array', items: { type: 'string' } },
        date: { type: 'string', description: 'ISO date YYYY-MM-DD, defaults to today' },
      },
      required: ['name', 'scored', 'total'],
    },
  },
  {
    name: 'complete_onboarding',
    description:
      'Mark onboarding as complete once all required info has been collected: grade, board, subjects, and name.',
    input_schema: {
      type: 'object' as const,
      properties: {},
    },
  },
];
