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
import { useAppStore } from '../store/useAppStore';
import { COURSES, SYLLABUS_TOTALS, STREAK_COUNT, BADGES } from '../data/mockData';
import type { Badge as BadgeType, Assessment } from '../types';

function scorePct(a: Assessment): number {
  return Math.round((a.scored / Math.max(a.total, 1)) * 100);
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
          const filled = i < (streak % 7 || 7);
          return (
            <div key={i} className={`flex-1 h-8 rounded-md flex items-center justify-center ${filled ? 'bg-warn/20 border border-warn/30' : 'bg-elev border border-border'}`}>
              {filled && <Icon name="flame" size={12} className="text-warn" />}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function BadgesGrid({ badges }: { badges: BadgeType[] }) {
  return (
    <Card padded>
      <SectionTitle>Achievements</SectionTitle>
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
        {badges.map((b) => (
          <div key={b.id} title={b.desc} className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border ${b.earned ? 'border-brand/20 bg-brand/5' : 'border-border bg-elev opacity-40'}`}>
            <span className="text-[22px]">{b.icon}</span>
            <span className="text-[10px] text-ink3 text-center leading-tight">{b.name}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

function FocusAreas() {
  const weak = COURSES.flatMap((c) =>
    c.assessments.filter((a) => scorePct(a) < 65).map((a) => ({ a, subject: c.name }))
  ).sort((x, y) => scorePct(x.a) - scorePct(y.a)).slice(0, 5);

  if (weak.length === 0) return null;

  return (
    <Card padded>
      <SectionTitle>Focus areas</SectionTitle>
      <p className="text-[12.5px] text-ink3 mb-3">Assessments scoring below 65% — prioritise these next.</p>
      <div className="flex flex-col gap-2">
        {weak.map(({ a, subject }) => (
          <div key={a.id} className="flex items-center gap-3">
            <SubjectDot subject={subject} size={24} />
            <div className="flex-1 min-w-0">
              <p className="text-[13px] text-ink2 truncate">{a.name}</p>
              <p className="text-[11px] text-ink4">{subject}</p>
            </div>
            <Badge tone="danger" size="xs">{scorePct(a)}%</Badge>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function ProgressPage() {
  const profile = useAppStore((s) => s.profile);
  const allAssessments = COURSES.flatMap((c) => c.assessments);
  const avgScore = allAssessments.length
    ? Math.round(allAssessments.reduce((s, a) => s + scorePct(a), 0) / allAssessments.length)
    : 0;
  const trendData = allAssessments.slice(-8).map((a) => ({ label: a.name.slice(0, 5), pct: scorePct(a) }));
  const syllabusPct = Math.round((SYLLABUS_TOTALS.done / Math.max(SYLLABUS_TOTALS.total, 1)) * 100);

  return (
    <PageWrapper>
      <div className="flex items-center gap-4 mb-8">
        <Avatar name={profile?.name ?? 'Student'} size={52} />
        <div>
          <h1 className="text-[20px] font-semibold tracking-tighter2">{profile?.name ?? 'Student'}</h1>
          <p className="text-[13px] text-ink4">Grade {profile?.grade} · {profile?.board}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <InsightCard icon="flame" label="Day streak" value={`${STREAK_COUNT}d`} tone="warn" />
        <InsightCard icon="check-circle" label="Syllabus" value={`${syllabusPct}%`} sub={`${SYLLABUS_TOTALS.done}/${SYLLABUS_TOTALS.total} chapters`} tone="ok" />
        <InsightCard icon="bar-chart-2" label="Avg score" value={`${avgScore}%`} sub={`${allAssessments.length} tests`} tone={avgScore >= 75 ? 'ok' : avgScore >= 60 ? 'warn' : 'danger'} />
        <InsightCard icon="book-open" label="Courses" value={COURSES.length} sub="enrolled" tone="brand" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <Card padded className="flex flex-col items-center justify-center py-6">
          <RingChart value={syllabusPct} size={140} stroke={14} label={`${syllabusPct}%`} sublabel="Syllabus done" />
        </Card>
        <Card padded>
          <SectionTitle>By subject</SectionTitle>
          <div className="flex flex-col gap-3">
            {COURSES.map((c) => (
              <div key={c.id} className="flex items-center gap-2">
                <SubjectDot subject={c.name} size={20} />
                <span className="text-[12px] text-ink3 w-24 truncate">{c.name}</span>
                <div className="flex-1"><ProgressBar value={c.progress} size="sm" tone={c.progress >= 80 ? 'ok' : 'brand'} /></div>
                <span className="text-[11px] text-ink4 ring-num w-8 text-right">{c.progress}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {trendData.length > 0 && (
        <Card padded className="mb-6">
          <SectionTitle>Assessment trend</SectionTitle>
          <MarksTrend data={trendData} height={100} />
        </Card>
      )}

      <div className="mb-6"><StreakCard streak={STREAK_COUNT} /></div>
      <div className="mb-6"><FocusAreas /></div>
      <BadgesGrid badges={BADGES} />
    </PageWrapper>
  );
}
