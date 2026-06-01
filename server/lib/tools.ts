import { SchemaType, type FunctionDeclaration } from '@google/generative-ai';

export const tools: FunctionDeclaration[] = [
  {
    name: 'update_profile',
    description:
      'Update the student profile — name, grade, board, subjects, study times, or daily goal. Call this whenever the student shares any of this information.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        name:        { type: SchemaType.STRING },
        grade:       { type: SchemaType.STRING },
        board:       { type: SchemaType.STRING },
        subjects:    { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
        study_times: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
        daily_goal:  { type: SchemaType.STRING },
      },
    },
  },
  {
    name: 'mark_chapters_done',
    description: 'Mark one or more chapters as completed. Use chapter IDs from the student context.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        chapter_ids: {
          type: SchemaType.ARRAY,
          items: { type: SchemaType.STRING },
          description: 'UUIDs of chapters to mark as done',
        },
      },
      required: ['chapter_ids'],
    },
  },
  {
    name: 'add_study_session',
    description: 'Add a study session to the student plan.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        course_id:        { type: SchemaType.STRING },
        topic:            { type: SchemaType.STRING, description: 'What the session covers' },
        date:             { type: SchemaType.STRING, description: 'ISO date YYYY-MM-DD' },
        duration_minutes: { type: SchemaType.NUMBER },
        scheduled_time:   { type: SchemaType.STRING, description: 'e.g. "7:00 PM"' },
      },
      required: ['topic', 'date', 'duration_minutes'],
    },
  },
  {
    name: 'log_assessment',
    description: 'Log a test or exam result. Call this when the student tells you their score.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        course_id:     { type: SchemaType.STRING },
        name:          { type: SchemaType.STRING, description: 'e.g. "Unit Test 2 — Electrostatics"' },
        scored:        { type: SchemaType.NUMBER },
        total:         { type: SchemaType.NUMBER },
        topics_tested: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
        date:          { type: SchemaType.STRING, description: 'ISO date YYYY-MM-DD, defaults to today' },
      },
      required: ['name', 'scored', 'total'],
    },
  },
  {
    name: 'complete_onboarding',
    description:
      'Mark onboarding as complete. Call this only after grade, board, subjects, AND name have all been collected.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {},
    },
  },
];
