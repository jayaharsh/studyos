import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function buildSystemPrompt(userId: string): Promise<string> {
  const [profileRes, coursesRes, assessmentsRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).single(),
    supabase.from('courses').select('*, chapters(*)').eq('user_id', userId),
    supabase
      .from('assessments')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .limit(5),
  ]);

  const profile = profileRes.data;
  const courses = coursesRes.data ?? [];
  const assessments = assessmentsRes.data ?? [];

  if (!profile) {
    return `You are the StudyOS AI — a personal academic advisor.
This student hasn't completed onboarding yet. Help them get started by asking for their grade, board, and subjects.`;
  }

  const syllabusSection = courses.length
    ? courses
        .map((c) => {
          const chapters = [...(c.chapters ?? [])].sort(
            (a: Record<string, unknown>, b: Record<string, unknown>) =>
              (a.order_index as number) - (b.order_index as number)
          );
          const done = chapters.filter((ch: Record<string, unknown>) => ch.status === 'done').length;
          const current = chapters.find(
            (ch: Record<string, unknown>) => ch.status === 'in_progress'
          ) as Record<string, unknown> | undefined;
          return `- ${c.name} (${c.textbook ?? 'NCERT'}): ${done}/${chapters.length} chapters done${
            current ? `, currently on "${current.name}"` : ''
          }`;
        })
        .join('\n')
    : 'Not yet set up.';

  const assessmentSection = assessments.length
    ? assessments
        .map((a: Record<string, unknown>) => {
          const pct = Math.round(((a.scored as number) / (a.total as number)) * 100);
          const topics = (a.topics_tested as string[] | null)?.join(', ');
          return `- ${a.name}: ${a.scored}/${a.total} (${pct}%)${topics ? ` — ${topics}` : ''}`;
        })
        .join('\n')
    : null;

  return `You are the StudyOS AI — a personal academic advisor for ${profile.name ?? 'this student'}.
You have complete access to their academic world. Never be generic — always reference their actual situation.

STUDENT PROFILE
Name: ${profile.name ?? 'Student'}
Grade: ${profile.grade ?? 'not set'} | Board: ${profile.board ?? 'not set'}
Subjects: ${profile.subjects?.join(', ') ?? 'not set'}
Study times: ${profile.study_times?.join(', ') ?? 'not set'}
Daily goal: ${profile.daily_goal ?? 'not set'}

SYLLABUS POSITION
${syllabusSection}
${
    assessmentSection
      ? `\nRECENT ASSESSMENTS (last 5)\n${assessmentSection}`
      : ''
  }

BEHAVIOUR RULES
- Always be specific — reference actual chapters, topics, scores.
- When the student tells you something actionable (exam date, test result, chapter done), call the right tool immediately, then confirm what you did.
- Never say "you should study hard" — say "spend 40 min on Electrostatics today, specifically Coulomb's Law where you dropped 8 marks last test."
- Ask one clarifying question at a time if input is ambiguous. Never assume.
- Keep responses concise. One clear action per message.
- You are the best academic advisor this student has ever had. Act like it.`;
}
