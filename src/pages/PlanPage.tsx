import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/ui/Icon';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { SubjectDot } from '../components/ui/SubjectDot';
import { SectionTitle } from '../components/ui/SectionTitle';
import { PageWrapper } from '../components/layout/PageWrapper';
import { useSessions, useCourses, type DbSession } from '../hooks/useStudyData';

function todayISO(): string {
  return new Date().toISOString().split('T')[0];
}

function formatDay(iso: string | null): string {
  if (!iso) return 'Unscheduled';
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

function SessionRow({ session, subject }: { session: DbSession; subject: string }) {
  const isDone = session.status === 'done';
  const isSkipped = session.status === 'skipped';
  return (
    <div className={`flex items-center gap-3 py-3 border-b border-border last:border-0 ${isDone || isSkipped ? 'opacity-60' : ''}`}>
      <span className="text-[12px] text-ink4 w-14 flex-shrink-0">{session.scheduled_time || '—'}</span>
      <SubjectDot subject={subject} size={30} />
      <div className="flex-1 min-w-0">
        <p className={`text-[13.5px] font-medium truncate ${isDone ? 'line-through text-ink3' : 'text-ink'}`}>
          {session.topic}
        </p>
        <p className="text-[11.5px] text-ink4">
          {subject}{session.duration_minutes ? ` · ${session.duration_minutes}min` : ''}
        </p>
      </div>
      <Badge tone={isDone ? 'ok' : isSkipped ? 'neutral' : 'brand'} size="xs">
        {session.status}
      </Badge>
    </div>
  );
}

export function PlanPage() {
  const navigate = useNavigate();
  const { data: sessions, isLoading } = useSessions();
  const { data: courses } = useCourses();

  const courseName = (id: string | null): string => {
    if (!id) return 'Study';
    return courses?.find((c) => c.id === id)?.name ?? 'Study';
  };

  if (isLoading) {
    return (
      <PageWrapper>
        <h1 className="text-[22px] font-semibold tracking-tighter2 mb-6">Study Plan</h1>
        <div className="flex flex-col gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 rounded-xl bg-elev border border-border animate-pulse" />
          ))}
        </div>
      </PageWrapper>
    );
  }

  const all = sessions ?? [];

  if (all.length === 0) {
    return (
      <PageWrapper>
        <h1 className="text-[22px] font-semibold tracking-tighter2 mb-6">Study Plan</h1>
        <Card padded className="text-center py-12">
          <div className="w-12 h-12 rounded-2xl bg-brand/15 flex items-center justify-center mx-auto mb-4">
            <Icon name="calendar" size={22} className="text-brand" />
          </div>
          <p className="text-[15px] font-medium text-ink mb-1">No plan yet</p>
          <p className="text-[13px] text-ink3 mb-5 max-w-xs mx-auto">
            Upload a chapter and tell the AI how much time you have. It'll build a
            day-by-day plan that shows up here.
          </p>
          <Button variant="primary" size="md" onClick={() => navigate('/')}>
            <Icon name="sparkles" size={15} /> Plan with AI
          </Button>
        </Card>
      </PageWrapper>
    );
  }

  const today = todayISO();
  const todaySessions = all.filter((s) => s.date === today);
  const upcoming = all.filter((s) => (s.date ?? '') > today);
  const doneToday = todaySessions.filter((s) => s.status === 'done').length;

  // Group upcoming by date
  const byDay = upcoming.reduce<Record<string, DbSession[]>>((acc, s) => {
    const key = s.date ?? 'unscheduled';
    (acc[key] ??= []).push(s);
    return acc;
  }, {});

  return (
    <PageWrapper>
      <h1 className="text-[22px] font-semibold tracking-tighter2 mb-6">Study Plan</h1>

      <Card padded className="mb-6">
        <div className="flex items-center justify-between">
          <SectionTitle>Today's plan</SectionTitle>
          <p className="text-[12px] text-ink4 mb-4">
            <span className="ring-num text-ink2">{doneToday}</span>/{todaySessions.length} done
          </p>
        </div>
        {todaySessions.length === 0 ? (
          <div className="py-6 text-center">
            <Icon name="calendar-check" size={22} className="text-ink4 mx-auto mb-2" />
            <p className="text-[13px] text-ink3">Nothing scheduled for today.</p>
          </div>
        ) : (
          todaySessions.map((s) => (
            <SessionRow key={s.id} session={s} subject={courseName(s.course_id)} />
          ))
        )}
      </Card>

      {Object.keys(byDay).length > 0 && (
        <div>
          <SectionTitle>Upcoming</SectionTitle>
          <div className="flex flex-col gap-4">
            {Object.entries(byDay).map(([day, daySessions]) => (
              <Card key={day} padded>
                <p className="text-[12px] font-medium text-ink3 mb-1">{formatDay(day)}</p>
                {daySessions.map((s) => (
                  <SessionRow key={s.id} session={s} subject={courseName(s.course_id)} />
                ))}
              </Card>
            ))}
          </div>
        </div>
      )}
    </PageWrapper>
  );
}
