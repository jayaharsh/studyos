import { Icon } from '../components/ui/Icon';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
import { RingChart } from '../components/ui/RingChart';
import { SubjectDot } from '../components/ui/SubjectDot';
import { MarksTrend } from '../components/ui/MarksTrend';
import { SectionTitle } from '../components/ui/SectionTitle';
import { Avatar } from '../components/ui/Avatar';
import { PageWrapper } from '../components/layout/PageWrapper';
import { useAuth } from '../contexts/AuthContext';
import {
  useCourses,
  useAssessments,
  useSessions,
  courseProgress,
  type DbAssessment,
  type DbCourse,
  type DbSession,
} from '../hooks/useStudyData';

function scorePct(a: DbAssessment): number {
  return Math.round((a.scored / Math.max(a.total, 1)) * 100);
}

/** Local-calendar YYYY-MM-DD. Dates in Supabase are stored date-only, so
 *  toISOString() would shift the day for anyone east/west of UTC. */
function isoLocal(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Consecutive days ending today (or yesterday, so an in-progress day doesn't
 * break the run) that have at least one completed study session.
 *
 * NOTE: derived from `study_sessions`, not `user_activity` — that table exists
 * but is empty and nothing writes to it yet (see the P3 "real streak system"
 * item in TODO.md). Swap the source here once activity logging ships.
 */
function computeStreak(sessions: DbSession[]): number {
  const doneDays = new Set(
    sessions.filter((s) => s.status === 'done' && s.date).map((s) => s.date as string)
  );
  if (doneDays.size === 0) return 0;

  const cursor = new Date();
  if (!doneDays.has(isoLocal(cursor))) cursor.setDate(cursor.getDate() - 1);

  let streak = 0;
  while (doneDays.has(isoLocal(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function InsightCard({
  icon, label, value, sub, tone = 'default',
}: {
  icon: string; label: string; value: string | number; sub?: string;
  tone?: 'default' | 'ok' | 'warn' | 'brand' | 'danger';
}) {
  const toneColor = { default: 'text-ink2', ok: 'text-ok', warn: 'text-warn', brand: 'text-brand', danger: 'text-danger' }[tone];
  const toneBg = { default: 'bg-elev', ok: 'bg-ok/10', warn: 'bg-warn/10', brand: 'bg-brand/10', danger: 'bg-danger/10' }[tone];
  return (
    <Card padded className="flex flex-col gap-1">
      <div className={`w-8 h-8 rounded-lg ${toneBg} flex items-center justify-center mb-1`}>
        <Icon name={icon} size={15} className={toneColor} />
      </div>
      <span className={`text-[22px] font-semibold ring-num ${toneColor}`}>{value}</span>
      <span className="text-[12px] font-medium text-ink2">{label}</span>
      {sub && <span className="text-[11px] text-ink4">{sub}</span>}
    </Card>
  );
}

function StreakCard({ streak }: { streak: number }) {
  return (
    <Card padded>
      <div className="flex items-center justify-between mb-4">
        <SectionTitle>Study streak</SectionTitle>
        <div className="flex items-center gap-1.5 mb-4">
          <Icon name="flame" size={16} className="text-warn" />
          <span className="text-[18px] font-semibold ring-num text-warn">{streak}</span>
          <span className="text-[12px] text-ink4">days</span>
        </div>
      </div>
      <div className="flex gap-1.5">
        {Array.from({ length: 7 }).map((_, i) => {
          const filled = streak > 0 && i < (streak % 7 || 7);
          return (
            <div key={i} className={`flex-1 h-8 rounded-md flex items-center justify-center ${filled ? 'bg-warn/20 border border-warn/30' : 'bg-elev border border-border'}`}>
              {filled && <Icon name="flame" size={12} className="text-warn" />}
            </div>
          );
        })}
      </div>
      {streak === 0 && (
        <p className="text-[11.5px] text-ink4 mt-3">
          Complete a study session to start your streak.
        </p>
      )}
    </Card>
  );
}

/** The payoff of the quiz feature: every topic the grader flagged as weak,
 *  ranked by how often it has come up across assessments. */
function WeakTopics({ assessments }: { assessments: DbAssessment[] }) {
  const counts = new Map<string, number>();
  assessments.forEach((a) =>
    (a.topics_tested ?? []).forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1))
  );
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);

  return (
    <Card padded>
      <SectionTitle>Topics to revisit</SectionTitle>
      {ranked.length === 0 ? (
        <p className="text-[12.5px] text-ink3">
          No weak topics flagged yet — take a chapter quiz and the ones you miss will show up here.
        </p>
      ) : (
        <>
          <p className="text-[12.5px] text-ink3 mb-3">Flagged by quiz grading — most frequent first.</p>
          <div className="flex flex-wrap gap-2">
            {ranked.map(([topic, n]) => (
              <span
                key={topic}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-warn/30 bg-warn/5 text-[12px] text-ink2"
              >
                {topic}
                {n > 1 && <span className="text-[10px] text-warn ring-num">×{n}</span>}
              </span>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}

function FocusAreas({
  assessments, courseNameById,
}: {
  assessments: DbAssessment[]; courseNameById: Map<string, string>;
}) {
  const weak = assessments
    .filter((a) => scorePct(a) < 65)
    .sort((x, y) => scorePct(x) - scorePct(y))
    .slice(0, 5);

  if (weak.length === 0) return null;

  return (
    <Card padded>
      <SectionTitle>Focus areas</SectionTitle>
      <p className="text-[12.5px] text-ink3 mb-3">Assessments scoring below 65% — prioritise these next.</p>
      <div className="flex flex-col gap-2">
        {weak.map((a) => {
          const subject = (a.course_id && courseNameById.get(a.course_id)) || 'General';
          return (
            <div key={a.id} className="flex items-center gap-3">
              <SubjectDot subject={subject} size={24} />
              <div className="flex-1 min-w-0">
                <p className="text-[13px] text-ink2 truncate">{a.name}</p>
                <p className="text-[11px] text-ink4">{subject}</p>
              </div>
              <Badge tone="danger" size="xs">{scorePct(a)}%</Badge>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function EmptyProgress() {
  return (
    <Card padded className="flex flex-col items-center text-center py-10 gap-2">
      <div className="w-10 h-10 rounded-xl bg-brand/10 flex items-center justify-center mb-1">
        <Icon name="bar-chart-2" size={18} className="text-brand" />
      </div>
      <p className="text-[14px] font-medium text-ink2">Nothing to chart yet</p>
      <p className="text-[12.5px] text-ink3 max-w-sm">
        Upload a chapter PDF from the Home chat and StudyOS will build your plan, quiz you on it,
        and track weak topics here.
      </p>
    </Card>
  );
}

export function ProgressPage() {
  const { profile } = useAuth();
  const coursesQ     = useCourses();
  const assessmentsQ = useAssessments();
  const sessionsQ    = useSessions();

  const isLoading = coursesQ.isLoading || assessmentsQ.isLoading || sessionsQ.isLoading;
  const error     = coursesQ.error ?? assessmentsQ.error ?? sessionsQ.error;

  const courses: DbCourse[]         = coursesQ.data ?? [];
  const assessments: DbAssessment[] = assessmentsQ.data ?? [];
  const sessions: DbSession[]       = sessionsQ.data ?? [];

  const header = (
    <div className="flex items-center gap-4 mb-8">
      <Avatar name={profile?.name ?? 'Student'} size={52} />
      <div>
        <h1 className="text-[20px] font-semibold tracking-tighter2">{profile?.name ?? 'Student'}</h1>
        <p className="text-[13px] text-ink4">Grade {profile?.grade} · {profile?.board}</p>
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <PageWrapper>
        {header}
        <Card padded className="py-10 text-center text-[13px] text-ink3">Loading your progress…</Card>
      </PageWrapper>
    );
  }

  if (error) {
    return (
      <PageWrapper>
        {header}
        <Card padded className="py-10 text-center">
          <p className="text-[14px] font-medium text-ink2 mb-1">Couldn't load progress</p>
          <p className="text-[12.5px] text-ink3">{error instanceof Error ? error.message : 'Please try again.'}</p>
        </Card>
      </PageWrapper>
    );
  }

  if (courses.length === 0 && assessments.length === 0) {
    return (
      <PageWrapper>
        {header}
        <EmptyProgress />
      </PageWrapper>
    );
  }

  const totalChapters = courses.reduce((n, c) => n + c.chapters.length, 0);
  const doneChapters  = courses.reduce((n, c) => n + c.chapters.filter((ch) => ch.status === 'done').length, 0);
  const syllabusPct   = Math.round((doneChapters / Math.max(totalChapters, 1)) * 100);

  const avgScore = assessments.length
    ? Math.round(assessments.reduce((s, a) => s + scorePct(a), 0) / assessments.length)
    : 0;

  // Assessments arrive newest-first; the trend reads left-to-right oldest-first.
  const trendData = [...assessments]
    .reverse()
    .slice(-8)
    .map((a) => ({ label: a.name.slice(0, 5), pct: scorePct(a) }));

  const streak         = computeStreak(sessions);
  const courseNameById = new Map(courses.map((c) => [c.id, c.name]));

  return (
    <PageWrapper>
      {header}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <InsightCard icon="flame" label="Day streak" value={`${streak}d`} tone="warn" />
        <InsightCard icon="check-circle" label="Syllabus" value={`${syllabusPct}%`} sub={`${doneChapters}/${totalChapters} chapters`} tone="ok" />
        <InsightCard
          icon="bar-chart-2"
          label="Avg score"
          value={assessments.length ? `${avgScore}%` : '—'}
          sub={`${assessments.length} ${assessments.length === 1 ? 'test' : 'tests'}`}
          tone={!assessments.length ? 'default' : avgScore >= 75 ? 'ok' : avgScore >= 60 ? 'warn' : 'danger'}
        />
        <InsightCard icon="book-open" label="Courses" value={courses.length} sub="enrolled" tone="brand" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <Card padded className="flex flex-col items-center justify-center py-6">
          <RingChart value={syllabusPct} size={140} stroke={14} label={`${syllabusPct}%`} sublabel="Syllabus done" />
        </Card>
        <Card padded>
          <SectionTitle>By subject</SectionTitle>
          {courses.length === 0 ? (
            <p className="text-[12.5px] text-ink3">No courses yet.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {courses.map((c) => {
                const pct = courseProgress(c);
                return (
                  <div key={c.id} className="flex items-center gap-2">
                    <SubjectDot subject={c.name} size={20} />
                    <span className="text-[12px] text-ink3 w-24 truncate">{c.name}</span>
                    <div className="flex-1"><ProgressBar value={pct} size="sm" tone={pct >= 80 ? 'ok' : 'brand'} /></div>
                    <span className="text-[11px] text-ink4 ring-num w-8 text-right">{pct}%</span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {trendData.length > 0 && (
        <Card padded className="mb-6">
          <SectionTitle>Assessment trend</SectionTitle>
          <MarksTrend data={trendData} height={100} />
        </Card>
      )}

      <div className="mb-6"><StreakCard streak={streak} /></div>
      <div className="mb-6"><WeakTopics assessments={assessments} /></div>
      <FocusAreas assessments={assessments} courseNameById={courseNameById} />
    </PageWrapper>
  );
}
