import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../components/ui/Icon';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';
import { SubjectDot } from '../components/ui/SubjectDot';
import { SubjectChip } from '../components/ui/SubjectChip';
import { MarksTrend } from '../components/ui/MarksTrend';
import { SectionTitle } from '../components/ui/SectionTitle';
import { PageWrapper } from '../components/layout/PageWrapper';
import { COURSES, SYLLABUS_TOTALS } from '../data/mockData';
import type { Course, Assessment } from '../types';

function scorePct(a: Assessment): number {
  return Math.round((a.scored / Math.max(a.total, 1)) * 100);
}

function formatDate(iso: string): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function weakestAssessment(course: Course): string {
  if (!course.assessments.length) return 'Not assessed yet';
  const worst = course.assessments.reduce((a, b) => (scorePct(a) < scorePct(b) ? a : b));
  return `${worst.name} (${scorePct(worst)}%)`;
}

function SyllabusMap({ course }: { course: Course }) {
  const [expanded, setExpanded] = useState<string[]>([course.chapters[0]?.id ?? '']);

  const toggle = (id: string) =>
    setExpanded((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <div className="flex flex-col gap-2">
      {course.chapters.map((ch) => {
        const open = expanded.includes(ch.id);
        const topicCount = ch.topics.length;
        const doneCount =
          ch.status === 'done'
            ? topicCount
            : ch.topicStatus
            ? Object.values(ch.topicStatus).filter(Boolean).length
            : 0;
        const pct = topicCount > 0 ? Math.round((doneCount / topicCount) * 100) : 0;

        const statusTone: Record<typeof ch.status, 'ok' | 'brand' | 'neutral'> = {
          done: 'ok',
          in_progress: 'brand',
          next: 'neutral',
          locked: 'neutral',
        };

        return (
          <Card key={ch.id} padded>
            <button className="w-full flex items-center gap-3 text-left" onClick={() => toggle(ch.id)}>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[13.5px] font-medium text-ink">{ch.name}</span>
                  <div className="flex items-center gap-2">
                    <Badge tone={statusTone[ch.status]} size="xs">
                      {ch.status.replace('_', ' ')}
                    </Badge>
                    <span className="text-[11px] text-ink4 ring-num">{doneCount}/{topicCount}</span>
                  </div>
                </div>
                {ch.status !== 'locked' && (
                  <ProgressBar value={pct} size="sm" tone={ch.status === 'done' ? 'ok' : 'brand'} />
                )}
              </div>
              <Icon name={open ? 'chevron-up' : 'chevron-down'} size={14} className="text-ink4 flex-shrink-0" />
            </button>
            {open && (
              <div className="mt-3 flex flex-col gap-1 pl-1">
                {ch.topics.map((topic) => {
                  const done =
                    ch.status === 'done' ||
                    (ch.topicStatus ? ch.topicStatus[topic] === true : false);
                  return (
                    <div key={topic} className="flex items-center gap-2 py-1">
                      <div className={`w-4 h-4 rounded flex items-center justify-center border ${done ? 'bg-ok border-ok' : 'border-border bg-elev'}`}>
                        {done && <Icon name="check" size={10} className="text-white" />}
                      </div>
                      <span className={`text-[13px] flex-1 ${done ? 'text-ink3 line-through' : 'text-ink2'}`}>
                        {topic}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}

function PerformanceTab({ course }: { course: Course }) {
  const assessments = course.assessments;
  const trendData = assessments.slice(-6).map((a) => ({
    label: a.name.slice(0, 6),
    pct: scorePct(a),
  }));

  return (
    <div className="flex flex-col gap-6">
      {trendData.length > 0 && (
        <Card padded>
          <SectionTitle>Score trend</SectionTitle>
          <MarksTrend data={trendData} />
        </Card>
      )}
      <div className="flex flex-col gap-2">
        {assessments.length === 0 ? (
          <Card padded className="text-center py-8">
            <Icon name="file-check" size={24} className="text-ink4 mx-auto mb-2" />
            <p className="text-[13px] text-ink3">No assessments yet</p>
          </Card>
        ) : (
          assessments.map((a) => {
            const pct = scorePct(a);
            return (
              <Card key={a.id} padded className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-[13px] font-bold ring-num flex-shrink-0 ${pct >= 80 ? 'bg-ok/15 text-ok' : pct >= 60 ? 'bg-brand/15 text-brand' : 'bg-danger/15 text-danger'}`}>
                  {pct}
                </div>
                <div className="flex-1">
                  <p className="text-[13px] font-medium text-ink">{a.name}</p>
                  <p className="text-[11.5px] text-ink4">{a.scored}/{a.total} · {formatDate(a.date)}</p>
                </div>
                <Badge tone={pct >= 80 ? 'ok' : pct >= 60 ? 'brand' : 'danger'} size="xs">
                  {pct >= 80 ? 'Pass' : pct >= 60 ? 'Fair' : 'Needs work'}
                </Badge>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}

export function CourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'syllabus' | 'performance'>('syllabus');

  const course = COURSES.find((c) => c.id === courseId);
  if (!course) {
    return (
      <PageWrapper>
        <p className="text-ink3">Course not found.</p>
        <Button variant="ghost" size="sm" onClick={() => navigate('/courses')}>Back</Button>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <button onClick={() => navigate('/courses')} className="flex items-center gap-1.5 text-ink4 hover:text-ink text-[13px] mb-6 transition-colors">
        <Icon name="arrow-left" size={14} /> Back
      </button>

      <div className="flex items-start gap-4 mb-6">
        <SubjectDot subject={course.name} size={48} />
        <div className="flex-1">
          <h1 className="text-[20px] font-semibold tracking-tighter2 text-ink mb-2">{course.name}</h1>
          <div className="flex items-center gap-4 text-[12px] text-ink4 flex-wrap">
            <span className="flex items-center gap-1"><Icon name="list" size={12} />{course.chaptersTotal} chapters</span>
            <span className="flex items-center gap-1"><Icon name="check-circle" size={12} />{course.chaptersDone} done</span>
            {course.assessments.length > 0 && (
              <span className="flex items-center gap-1 text-warn">
                <Icon name="alert-triangle" size={12} />Weakest: {weakestAssessment(course)}
              </span>
            )}
          </div>
        </div>
      </div>

      <Card padded className="mb-6">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[13px] text-ink3">Overall progress</span>
          <span className="text-[12px] text-ink4 ring-num">{course.progress}%</span>
        </div>
        <ProgressBar value={course.progress} tone={course.progress >= 80 ? 'ok' : 'brand'} />
        <p className="text-[12px] text-ink4 mt-2">Up next: <span className="text-ink2 font-medium">{course.nextChapter}</span></p>
      </Card>

      <div className="flex gap-1 bg-elev border border-border rounded-xl p-1 mb-6 w-fit">
        {(['syllabus', 'performance'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-1.5 rounded-lg text-[13px] font-medium transition-all capitalize ${tab === t ? 'bg-surface text-ink shadow-sm' : 'text-ink4 hover:text-ink'}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'syllabus' ? <SyllabusMap course={course} /> : <PerformanceTab course={course} />}
    </PageWrapper>
  );
}

export function CoursesPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('All');
  const syllabusPct = Math.round((SYLLABUS_TOTALS.done / Math.max(SYLLABUS_TOTALS.total, 1)) * 100);
  const subjects = ['All', ...COURSES.map((c) => c.name)];
  const filtered = filter === 'All' ? COURSES : COURSES.filter((c) => c.name === filter);

  return (
    <PageWrapper>
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-[22px] font-semibold tracking-tighter2">Courses</h1>
        <div className="text-[12px] text-ink4"><span className="ring-num">{syllabusPct}%</span> covered</div>
      </div>
      <p className="text-[13.5px] text-ink3 mb-6">
        {COURSES.length} courses · {SYLLABUS_TOTALS.done}/{SYLLABUS_TOTALS.total} chapters done
      </p>

      <div className="flex flex-wrap gap-2 mb-6">
        {subjects.map((s) => (
          <SubjectChip key={s} subject={s} selected={filter === s} onClick={() => setFilter(s)} />
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((course) => (
          <Card key={course.id} hover padded className="cursor-pointer" onClick={() => navigate(`/courses/${course.id}`)}>
            <div className="flex items-start gap-3 mb-3">
              <SubjectDot subject={course.name} size={36} />
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-semibold text-ink line-clamp-1">{course.name}</p>
                <p className="text-[12px] text-ink4 mt-0.5 line-clamp-1">Next: {course.nextChapter}</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-[11.5px] text-ink4 mb-2">
              <span>{course.chaptersDone}/{course.chaptersTotal} chapters</span>
              <span className="ring-num">{course.progress}%</span>
            </div>
            <ProgressBar value={course.progress} size="sm" tone={course.progress >= 80 ? 'ok' : 'brand'} />
            <div className="flex items-center gap-2 mt-3">
              {course.assessments.length > 0 && <Badge tone="brand" size="xs">{course.assessments.length} tests</Badge>}
              <Badge tone="neutral" size="xs">{course.lastStudiedDaysAgo === 0 ? 'Today' : `${course.lastStudiedDaysAgo}d ago`}</Badge>
            </div>
          </Card>
        ))}
      </div>
    </PageWrapper>
  );
}
