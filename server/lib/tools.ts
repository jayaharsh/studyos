import type { Tool } from './ai.js';

export const tools: Tool[] = [
  {
    type: 'function',
    function: {
      name: 'update_profile',
      description:
        'Update the student profile. Only include the fields you actually have values for — omit the rest entirely (do not pass null).',
      parameters: {
        type: 'object',
        properties: {
          name:        { type: ['string', 'null'] },
          grade:       { type: ['string', 'null'] },
          board:       { type: ['string', 'null'] },
          subjects:    { type: ['string', 'null'], description: 'Comma-separated list of subjects, e.g. "Physics, Chemistry, Maths"' },
          study_times: { type: ['string', 'null'], description: 'Comma-separated study times, e.g. "morning, evening"' },
          daily_goal:  { type: ['string', 'null'] },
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
      description: 'Add a study session to the student plan. Omit optional fields you do not have — do not pass null.',
      parameters: {
        type: 'object',
        properties: {
          course_id:        { type: ['string', 'null'] },
          topic:            { type: 'string', description: 'What the session covers' },
          date:             { type: 'string', description: 'ISO date YYYY-MM-DD' },
          duration_minutes: { type: 'number' },
          scheduled_time:   { type: ['string', 'null'], description: 'e.g. "7:00 PM"' },
        },
        required: ['topic', 'date', 'duration_minutes'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'log_assessment',
      description: 'Log a test or exam result. Omit optional fields you do not have — do not pass null.',
      parameters: {
        type: 'object',
        properties: {
          course_id:     { type: ['string', 'null'] },
          name:          { type: 'string', description: 'e.g. "Unit Test 2 — Electrostatics"' },
          scored:        { type: 'number' },
          total:         { type: 'number' },
          topics_tested: { type: ['array', 'null'], items: { type: 'string' } },
          date:          { type: ['string', 'null'], description: 'ISO date YYYY-MM-DD, defaults to today' },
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
