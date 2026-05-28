import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/ui/Icon';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { SubjectDot } from '../components/ui/SubjectDot';
import { SectionTitle } from '../components/ui/SectionTitle';
import { PageWrapper } from '../components/layout/PageWrapper';
import { useAppStore } from '../store/useAppStore';
import { WEEK } from '../data/mockData';
import type { Session, WeekDay } from '../types';

function WeekView({ week }: { week: WeekDay[] }) {
  const maxHours = Math.max(...week.map((d) => d.hoursDone), 1);

  return (
    <Card padded>
      <SectionTitle>This week</SectionTitle>
      <div className="flex items-end gap-2" style={{ height: 80 }}>
        {week.map((d, i) => {
          const h = d.hoursDone > 0 ? Math.max(8, (d.hoursDone / maxHours) * 56) : 4;
          return (
            <div key={i} className="flex-1 flex flex-col items-center gap-1">
              <span className="text-[10px] text-ink4 ring-num">
                {d.hoursDone > 0 ? `${d.hoursDone}h` : ''}
              </span>
              <div
                className={`w-full rounded-md transition-colors ${
                  d.isToday ? 'bg-brand' : d.hoursDone > 0 ? 'bg-elev2' : 'bg-elev'
                }`}
                style={{ height: h }}
              />
              <span className={`text-[10px] font-medium ${d.isToday ? 'text-brand' : 'text-ink4'}`}>
                {d.short}
              </span>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-4 mt-3 text-[12px] text-ink4">
        <span>
          <span className="ring-num text-ink2">
            {week.reduce((s, d) => s + d.hoursDone, 0).toFixed(1)}h
          </span>{' '}
          studied this week
        </span>
        <span>
          <span className="ring-num text-ink2">
            {week.reduce((s, d) => s + d.sessions, 0)}
          </span>{' '}
          sessions planned
        </span>
      </div>
    </Card>
  );
}

function SessionRow({
  session,
  onStart,
  onToggle,
}: {
  session: Session;
  onStart: () => void;
  onToggle: () => void;
}) {
  const isDone = session.status === 'done';
  const isSkipped = session.status === 'skipped';

  return (
    <div
      className={`flex items-center gap-3 py-3 border-b border-border last:border-0 ${
        isDone || isSkipped ? 'opacity-60' : ''
      }`}
    >
      <button
        onClick={onToggle}
        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
          isDone ? 'bg-ok border-ok' : 'border-border hover:border-brand'
        }`}
      >
        {isDone && <Icon name="check" size={10} className="text-white" />}
      </button>

      <span className="text-[12px] text-ink4 w-12 flex-shrink-0">{session.time}</span>

      <SubjectDot subject={session.subject} size={30} />

      <div className="flex-1 min-w-0">
        <p
          className={`text-[13.5px] font-medium truncate ${
            isDone ? 'line-through text-ink3' : 'text-ink'
          }`}
        >
          {session.topic}
        </p>
        <p className="text-[11.5px] text-ink4">
          {session.subject} · {session.durationMin}min
        </p>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <Badge tone={isDone ? 'ok' : isSkipped ? 'neutral' : 'brand'} size="xs">
          {session.status}
        </Badge>
        {!isDone && !isSkipped && (
          <Button variant="primary" size="sm" onClick={onStart}>
            Start
          </Button>
        )}
      </div>
    </div>
  );
}

function TodayTimeline({
  sessions,
  onStart,
  onToggle,
}: {
  sessions: Session[];
  onStart: (s: Session) => void;
  onToggle: (id: string) => void;
}) {
  const done = sessions.filter((s) => s.status === 'done').length;
  const totalMin = sessions.reduce((s, x) => s + x.durationMin, 0);

  return (
    <Card padded>
      <div className="flex items-center justify-between">
        <SectionTitle>Today's plan</SectionTitle>
        <p className="text-[12px] text-ink4 mb-4">
          <span className="ring-num text-ink2">{done}</span>/{sessions.length} done ·{' '}
          <span className="ring-num text-ink2">{totalMin}</span>min total
        </p>
      </div>
      {sessions.length === 0 ? (
        <div className="py-8 text-center">
          <Icon name="calendar-check" size={24} className="text-ink4 mx-auto mb-2" />
          <p className="text-[13px] text-ink3">Nothing scheduled</p>
        </div>
      ) : (
        sessions.map((s) => (
          <SessionRow
            key={s.id}
            session={s}
            onStart={() => onStart(s)}
            onToggle={() => onToggle(s.id)}
          />
        ))
      )}
    </Card>
  );
}

export function PlanPage() {
  const navigate = useNavigate();
  const [view, setView] = useState<'today' | 'week'>('today');

  const { sessions, updateSession, startSession } = useAppStore((s) => ({
    sessions: s.sessions,
    updateSession: s.updateSession,
    startSession: s.startSession,
  }));

  const handleStart = (session: Session) => {
    startSession(session);
    navigate('/session');
  };

  const handleToggle = (id: string) => {
    const s = sessions.find((x) => x.id === id);
    if (!s) return;
    updateSession(id, { status: s.status === 'done' ? 'upcoming' : 'done' });
  };

  return (
    <PageWrapper>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-[22px] font-semibold tracking-tighter2">Study Plan</h1>
        <div className="flex gap-1 bg-elev border border-border rounded-xl p-1">
          {(['today', 'week'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3 py-1 rounded-lg text-[12.5px] font-medium transition-all ${
                view === v ? 'bg-surface text-ink shadow-sm' : 'text-ink4 hover:text-ink'
              }`}
            >
              {v === 'today' ? 'Today' : 'This week'}
            </button>
          ))}
        </div>
      </div>

      {view === 'week' ? (
        <WeekView week={WEEK} />
      ) : (
        <TodayTimeline sessions={sessions} onStart={handleStart} onToggle={handleToggle} />
      )}
    </PageWrapper>
  );
}
