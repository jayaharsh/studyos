import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/ui/Icon';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';
import { SubjectDot } from '../components/ui/SubjectDot';
import { Avatar } from '../components/ui/Avatar';
import { SectionTitle } from '../components/ui/SectionTitle';
import { PageWrapper } from '../components/layout/PageWrapper';
import { useAppStore } from '../store/useAppStore';
import { useAuth } from '../contexts/AuthContext';
import {
  COURSES,
  STREAK_COUNT,
  WEEKLY_HOURS,
  SYLLABUS_TOTALS,
  mockAIResponse,
} from '../data/mockData';
import type { Session } from '../types';

function MetricCard({
  icon,
  label,
  value,
  sub,
  tone = 'default',
}: {
  icon: string;
  label: string;
  value: string | number;
  sub?: string;
  tone?: 'default' | 'ok' | 'warn' | 'brand';
}) {
  const toneColor = {
    default: 'text-ink2',
    ok: 'text-ok',
    warn: 'text-warn',
    brand: 'text-brand',
  }[tone];
  return (
    <Card padded className="flex flex-col gap-1">
      <div className="flex items-center gap-1.5 text-ink4 mb-1">
        <Icon name={icon} size={13} />
        <span className="text-[11px] uppercase tracking-wider font-medium">{label}</span>
      </div>
      <span className={`text-[22px] font-semibold ring-num ${toneColor}`}>{value}</span>
      {sub && <span className="text-[11.5px] text-ink4">{sub}</span>}
    </Card>
  );
}

function SessionCard({ session, onStart }: { session: Session; onStart: () => void }) {
  const course = COURSES.find((c) => c.name === session.subject);
  const isDone = session.status === 'done';

  return (
    <Card hover padded className="flex items-center gap-4">
      <div className="flex-shrink-0">
        <SubjectDot subject={session.subject} size={36} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-[13.5px] font-medium truncate ${isDone ? 'line-through text-ink3' : 'text-ink'}`}>
          {session.topic}
        </p>
        <p className="text-[12px] text-ink4 truncate">
          {course?.name ?? session.subject} · {session.durationMin}min
        </p>
        <p className="text-[11px] text-ink4 mt-0.5">{session.time}</p>
      </div>
      <div className="flex-shrink-0 flex flex-col items-end gap-2">
        <Badge
          tone={isDone ? 'ok' : session.status === 'skipped' ? 'neutral' : 'brand'}
          size="xs"
        >
          {session.status}
        </Badge>
        {!isDone && (
          <Button variant="primary" size="sm" onClick={onStart}>
            Start
          </Button>
        )}
      </div>
    </Card>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { sessions, startSession } = useAppStore((s) => ({
    sessions: s.sessions,
    startSession: s.startSession,
  }));

  const doneSessions = sessions.filter((s) => s.status === 'done').length;
  const weeklyPct = Math.round((WEEKLY_HOURS.done / WEEKLY_HOURS.goal) * 100);
  const syllabusPct = Math.round((SYLLABUS_TOTALS.done / Math.max(SYLLABUS_TOTALS.total, 1)) * 100);

  const handleStart = (session: Session) => {
    startSession(session);
    navigate('/session');
  };

  const aiTip = mockAIResponse('today', { name: profile?.name ?? undefined });
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';

  return (
    <PageWrapper>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tighter2">
            Good {greeting},{' '}
            <span className="text-brand">{profile?.name?.split(' ')[0] ?? 'Student'}</span> 👋
          </h1>
          <p className="text-[13.5px] text-ink3 mt-0.5">
            {doneSessions}/{sessions.length} sessions done today
          </p>
        </div>
        <Avatar name={profile?.name ?? 'S'} size={44} />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <MetricCard icon="flame" label="Streak" value={`${STREAK_COUNT}d`} sub="Keep it up!" tone="ok" />
        <MetricCard
          icon="clock"
          label="This week"
          value={`${WEEKLY_HOURS.done}h`}
          sub={`Goal: ${WEEKLY_HOURS.goal}h`}
          tone="brand"
        />
        <MetricCard
          icon="check-circle"
          label="Syllabus"
          value={`${syllabusPct}%`}
          sub={`${SYLLABUS_TOTALS.done}/${SYLLABUS_TOTALS.total} chapters`}
        />
        <MetricCard icon="book-open" label="Courses" value={COURSES.length} sub="enrolled" tone="warn" />
      </div>

      <Card padded className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[13px] font-medium text-ink2">Weekly study goal</span>
          <span className="text-[12px] text-ink4 ring-num">
            {WEEKLY_HOURS.done}h / {WEEKLY_HOURS.goal}h
          </span>
        </div>
        <ProgressBar value={weeklyPct} tone="brand" />
      </Card>

      <div className="mb-8">
        <SectionTitle
          action={
            <Button variant="ghost" size="sm" onClick={() => navigate('/plan')}>
              View plan <Icon name="arrow-right" size={13} />
            </Button>
          }
        >
          Today's sessions
        </SectionTitle>
        {sessions.length === 0 ? (
          <Card padded className="text-center py-10">
            <Icon name="calendar-check" size={28} className="text-ink4 mx-auto mb-2" />
            <p className="text-[13.5px] text-ink3">No sessions scheduled today.</p>
          </Card>
        ) : (
          <div className="flex flex-col gap-2">
            {sessions.map((s) => (
              <SessionCard key={s.id} session={s} onStart={() => handleStart(s)} />
            ))}
          </div>
        )}
      </div>

      <Card padded className="bg-brandSoft border-brand/20 mb-8">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-brand/20 flex items-center justify-center">
            <Icon name="sparkles" size={16} className="text-brand" />
          </div>
          <div className="flex-1">
            <p className="text-[12px] text-brand font-medium mb-1">AI Study Tip</p>
            <p className="text-[13px] text-ink2 leading-relaxed">{aiTip}</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => navigate('/tutor')}>
            Ask more
          </Button>
        </div>
      </Card>

      <div>
        <SectionTitle
          action={
            <Button variant="ghost" size="sm" onClick={() => navigate('/courses')}>
              All courses <Icon name="arrow-right" size={13} />
            </Button>
          }
        >
          Continue learning
        </SectionTitle>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {COURSES.slice(0, 3).map((course) => (
            <Card
              key={course.id}
              hover
              padded
              className="cursor-pointer"
              onClick={() => navigate(`/courses/${course.id}`)}
            >
              <div className="flex items-center gap-2 mb-3">
                <SubjectDot subject={course.name} size={28} />
                <span className="text-[11px] text-ink4 font-medium uppercase tracking-wider">
                  {course.name}
                </span>
              </div>
              <p className="text-[12px] font-medium text-ink mb-1 line-clamp-2">
                Up next: {course.nextChapter}
              </p>
              <p className="text-[12px] text-ink4 mb-3">
                {course.chaptersDone}/{course.chaptersTotal} chapters
              </p>
              <ProgressBar value={course.progress} size="sm" />
            </Card>
          ))}
        </div>
      </div>
    </PageWrapper>
  );
}
