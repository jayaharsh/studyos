import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../components/ui/Icon';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';
import { SubjectDot } from '../components/ui/SubjectDot';
import { SectionTitle } from '../components/ui/SectionTitle';
import { MarksTrend } from '../components/ui/MarksTrend';
import { PageWrapper } from '../components/layout/PageWrapper';
import {
  useCourses,
  useCourse,
  useAssessments,
  useDocuments,
  courseProgress,
  nextChapterName,
  type DbChapter,
  type DbAssessment,
} from '../hooks/useStudyData';
import { useAuth } from '../contexts/AuthContext';
import { getDocumentUrl } from '../lib/api';

// ── Shared bits ───────────────────────────────────────────────────────────────

const STATUS_TONE: Record<DbChapter['status'], 'ok' | 'brand' | 'neutral'> = {
  done: 'ok',
  in_progress: 'brand',
  next: 'neutral',
  locked: 'neutral',
};

function scorePct(a: DbAssessment): number {
  return Math.round((a.scored / Math.max(a.total, 1)) * 100);
}

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function LoadingState() {
  return (
    <PageWrapper>
      <div className="flex flex-col gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-20 rounded-xl bg-elev border border-border animate-pulse" />
        ))}
      </div>
    </PageWrapper>
  );
}

function EmptyCourses() {
  const navigate = useNavigate();
  return (
    <PageWrapper>
      <h1 className="text-[22px] font-semibold tracking-tighter2 mb-6">Courses</h1>
      <Card padded className="text-center py-12">
        <div className="w-12 h-12 rounded-2xl bg-brand/15 flex items-center justify-center mx-auto mb-4">
          <Icon name="upload" size={22} className="text-brand" />
        </div>
        <p className="text-[15px] font-medium text-ink mb-1">No courses yet</p>
        <p className="text-[13px] text-ink3 mb-5 max-w-xs mx-auto">
          Upload a chapter PDF on the home screen and the AI will set up your course,
          chapters, and study plan automatically.
        </p>
        <Button variant="primary" size="md" onClick={() => navigate('/')}>
          <Icon name="sparkles" size={15} /> Go to AI chat
        </Button>
      </Card>
    </PageWrapper>
  );
}

// ── Courses list ──────────────────────────────────────────────────────────────

export function CoursesPage() {
  const navigate = useNavigate();
  const { data: courses, isLoading, isError } = useCourses();

  if (isLoading) return <LoadingState />;
  if (isError) {
    return (
      <PageWrapper>
        <p className="text-danger text-[13.5px]">Couldn't load your courses. Try refreshing.</p>
      </PageWrapper>
    );
  }
  if (!courses || courses.length === 0) return <EmptyCourses />;

  const totalChapters = courses.reduce((n, c) => n + c.chapters.length, 0);
  const doneChapters = courses.reduce(
    (n, c) => n + c.chapters.filter((ch) => ch.status === 'done').length,
    0
  );
  const syllabusPct = totalChapters ? Math.round((doneChapters / totalChapters) * 100) : 0;

  return (
    <PageWrapper>
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-[22px] font-semibold tracking-tighter2">Courses</h1>
        <div className="text-[12px] text-ink4"><span className="ring-num">{syllabusPct}%</span> covered</div>
      </div>
      <p className="text-[13.5px] text-ink3 mb-6">
        {courses.length} course{courses.length === 1 ? '' : 's'} · {doneChapters}/{totalChapters} chapters done
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {courses.map((course) => {
          const pct = courseProgress(course);
          const done = course.chapters.filter((ch) => ch.status === 'done').length;
          return (
            <Card
              key={course.id}
              hover
              padded
              className="cursor-pointer"
              onClick={() => navigate(`/courses/${course.id}`)}
            >
              <div className="flex items-start gap-3 mb-3">
                <SubjectDot subject={course.name} size={36} />
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-semibold text-ink line-clamp-1">{course.name}</p>
                  <p className="text-[12px] text-ink4 mt-0.5 line-clamp-1">
                    Next: {nextChapterName(course)}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between text-[11.5px] text-ink4 mb-2">
                <span>{done}/{course.chapters.length} chapters</span>
                <span className="ring-num">{pct}%</span>
              </div>
              <ProgressBar value={pct} size="sm" tone={pct >= 80 ? 'ok' : 'brand'} />
              {course.textbook && (
                <div className="flex items-center gap-2 mt-3">
                  <Badge tone="neutral" size="xs">{course.textbook}</Badge>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </PageWrapper>
  );
}

// ── Course detail ─────────────────────────────────────────────────────────────

function SyllabusMap({ chapters, courseId }: { chapters: DbChapter[]; courseId: string }) {
  const navigate = useNavigate();
  const { data: docs = [] } = useDocuments(courseId);

  const sorted = [...chapters].sort((a, b) => a.order_index - b.order_index);
  const [expanded, setExpanded] = useState<string[]>([sorted[0]?.id ?? '']);

  const chapterIdsWithDocs = new Set(docs.map((d) => d.chapter_id).filter(Boolean));

  const toggle = (id: string) =>
    setExpanded((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  if (sorted.length === 0) {
    return (
      <Card padded className="text-center py-8">
        <p className="text-[13px] text-ink3">No chapters yet for this course.</p>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {sorted.map((ch) => {
        const open   = expanded.includes(ch.id);
        const topics = ch.topics ?? [];
        const done   = ch.status === 'done';
        const hasDoc = chapterIdsWithDocs.has(ch.id);
        return (
          <Card key={ch.id} padded>
            <button
              className="w-full flex items-center gap-3 text-left"
              onClick={() => toggle(ch.id)}
            >
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[13.5px] font-medium text-ink">{ch.name}</span>
                  <div className="flex items-center gap-2">
                    <Badge tone={STATUS_TONE[ch.status]} size="xs">
                      {ch.status.replace('_', ' ')}
                    </Badge>
                    <span className="text-[11px] text-ink4 ring-num">{topics.length} topics</span>
                  </div>
                </div>
                {ch.status !== 'locked' && (
                  <ProgressBar value={done ? 100 : 0} size="sm" tone={done ? 'ok' : 'brand'} />
                )}
              </div>
              <Icon
                name={open ? 'chevron-up' : 'chevron-down'}
                size={14}
                className="text-ink4 flex-shrink-0"
              />
            </button>

            {hasDoc && (
              <div className="mt-3 pt-3 border-t border-border flex justify-end">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/quiz/${ch.id}?courseId=${courseId}`);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand/10 border border-brand/20 text-brand text-[12px] font-medium hover:bg-brand/15 transition-colors"
                >
                  <Icon name="check-square" size={13} />
                  Take Quiz
                </button>
              </div>
            )}

            {open && topics.length > 0 && (
              <div className="mt-3 flex flex-col gap-1 pl-1">
                {topics.map((topic) => (
                  <div key={topic} className="flex items-center gap-2 py-1">
                    <div
                      className={`w-4 h-4 rounded flex items-center justify-center border ${
                        done ? 'bg-ok border-ok' : 'border-border bg-elev'
                      }`}
                    >
                      {done && <Icon name="check" size={10} className="text-white" />}
                    </div>
                    <span
                      className={`text-[13px] flex-1 ${
                        done ? 'text-ink3 line-through' : 'text-ink2'
                      }`}
                    >
                      {topic}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}

function PerformanceTab({ courseId }: { courseId: string }) {
  const { data: all } = useAssessments();
  const assessments = (all ?? []).filter((a) => a.course_id === courseId);
  const trendData = [...assessments]
    .reverse()
    .slice(-6)
    .map((a) => ({ label: a.name.slice(0, 6), pct: scorePct(a) }));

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
            <p className="text-[13px] text-ink3">No assessments yet. Tell the AI your test scores to track them here.</p>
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
                  {pct >= 80 ? 'Strong' : pct >= 60 ? 'Fair' : 'Needs work'}
                </Badge>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}

function Materials({ courseId }: { courseId: string }) {
  const { user } = useAuth();
  const { data: docs } = useDocuments(courseId);
  const [opening, setOpening] = useState<string | null>(null);

  if (!docs || docs.length === 0) return null;

  const open = async (id: string, path: string) => {
    if (!user) return;
    setOpening(id);
    try {
      const url = await getDocumentUrl(path, user.id);
      window.open(url, '_blank', 'noopener');
    } catch {
      // no-op; could surface a toast later
    } finally {
      setOpening(null);
    }
  };

  return (
    <Card padded className="mb-6">
      <p className="text-[13px] font-medium text-ink2 mb-3">Materials</p>
      <div className="flex flex-col gap-2">
        {docs.map((d) => {
          const filename = d.file_url.split('/').pop()?.replace(/^\d+-/, '') ?? 'Document.pdf';
          return (
            <button
              key={d.id}
              onClick={() => void open(d.id, d.file_url)}
              disabled={opening === d.id}
              className="flex items-center gap-3 p-2.5 rounded-lg border border-border hover:border-brand/40 hover:bg-white/5 transition-colors text-left disabled:opacity-50"
            >
              <div className="w-8 h-8 rounded-lg bg-danger/15 flex items-center justify-center flex-shrink-0">
                <Icon name="file-text" size={15} className="text-danger" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-medium text-ink truncate">{filename}</p>
                <p className="text-[11px] text-ink4">PDF · uploaded chapter</p>
              </div>
              <Icon name={opening === d.id ? 'loader' : 'external-link'} size={15} className="text-ink4 flex-shrink-0" />
            </button>
          );
        })}
      </div>
    </Card>
  );
}

export function CourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'syllabus' | 'performance'>('syllabus');
  const { data: course, isLoading } = useCourse(courseId);

  if (isLoading) return <LoadingState />;
  if (!course) {
    return (
      <PageWrapper>
        <p className="text-ink3 mb-3">Course not found.</p>
        <Button variant="ghost" size="sm" onClick={() => navigate('/courses')}>Back to courses</Button>
      </PageWrapper>
    );
  }

  const pct = courseProgress(course);
  const done = course.chapters.filter((c) => c.status === 'done').length;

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
            <span className="flex items-center gap-1"><Icon name="list" size={12} />{course.chapters.length} chapters</span>
            <span className="flex items-center gap-1"><Icon name="check-circle" size={12} />{done} done</span>
            {course.textbook && <span className="flex items-center gap-1"><Icon name="book-open" size={12} />{course.textbook}</span>}
          </div>
        </div>
      </div>

      <Card padded className="mb-6">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[13px] text-ink3">Overall progress</span>
          <span className="text-[12px] text-ink4 ring-num">{pct}%</span>
        </div>
        <ProgressBar value={pct} tone={pct >= 80 ? 'ok' : 'brand'} />
        <p className="text-[12px] text-ink4 mt-2">Up next: <span className="text-ink2 font-medium">{nextChapterName(course)}</span></p>
      </Card>

      <Materials courseId={course.id} />

      <div className="flex gap-1 bg-elev border border-border rounded-xl p-1 mb-6 w-fit">
        {(['syllabus', 'performance'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-1.5 rounded-lg text-[13px] font-medium transition-all capitalize ${tab === t ? 'bg-surface text-ink shadow-sm' : 'text-ink4 hover:text-ink'}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'syllabus' ? <SyllabusMap chapters={course.chapters} courseId={course.id} /> : <PerformanceTab courseId={course.id} />}
    </PageWrapper>
  );
}
