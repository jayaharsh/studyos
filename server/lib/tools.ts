import type { Tool } from './ai.js';

export const tools: Tool[] = [
  {
    type: 'function',
    function: {
      name: 'update_profile',
      description:
        'Update the student profile — name, grade, board, subjects, study times, or daily goal. Call this whenever the student shares any of this information.',
      parameters: {
        type: 'object',
        properties: {
          name:        { type: 'string' },
          grade:       { type: 'string' },
          board:       { type: 'string' },
          subjects:    { type: 'array', items: { type: 'string' } },
          study_times: { type: 'array', items: { type: 'string' } },
          daily_goal:  { type: 'string' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'mark_chapters_done',
      description: 'Mark one or more chapters as completed. Use chapter IDs from the student context.',
      parameters: {
        type: 'object',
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
  },
  {
    type: 'function',
    function: {
      name: 'add_study_session',
      description: 'Add a study session to the student plan.',
      parameters: {
        type: 'object',
        properties: {
          course_id:        { type: 'string' },
          topic:            { type: 'string', description: 'What the session covers' },
          date:             { type: 'string', description: 'ISO date YYYY-MM-DD' },
          duration_minutes: { type: 'number' },
          scheduled_time:   { type: 'string', description: 'e.g. "7:00 PM"' },
        },
        required: ['topic', 'date', 'duration_minutes'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'log_assessment',
      description: 'Log a test or exam result. Call this when the student tells you their score.',
      parameters: {
        type: 'object',
        properties: {
          course_id:     { type: 'string' },
          name:          { type: 'string', description: 'e.g. "Unit Test 2 — Electrostatics"' },
          scored:        { type: 'number' },
          total:         { type: 'number' },
          topics_tested: { type: 'array', items: { type: 'string' } },
          date:          { type: 'string', description: 'ISO date YYYY-MM-DD, defaults to today' },
        },
        required: ['name', 'scored', 'total'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'complete_onboarding',
      description:
        'Mark onboarding as complete. Call this only after grade, board, subjects, AND name have all been collected.',
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
];
