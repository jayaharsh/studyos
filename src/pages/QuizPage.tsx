import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { Icon } from '../components/ui/Icon';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { PageWrapper } from '../components/layout/PageWrapper';
import { useAuth } from '../contexts/AuthContext';
import { useCourse } from '../hooks/useStudyData';
import {
  generateQuiz,
  gradeQuiz,
  type QuizQuestion,
  type GradeQuizResponse,
} from '../lib/api';

type QuizState = 'loading' | 'taking' | 'results' | 'error';

export function QuizPage() {
  const { chapterId }    = useParams<{ chapterId: string }>();
  const [searchParams]   = useSearchParams();
  const navigate         = useNavigate();
  const { user }         = useAuth();
  const courseId         = searchParams.get('courseId');
  const { data: course } = useCourse(courseId ?? undefined);

  const chapter = course?.chapters.find((ch) => ch.id === chapterId);

  const [retakeKey, setRetakeKey] = useState(0);
  const [quizState, setQuizState] = useState<QuizState>('loading');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentQ, setCurrentQ]  = useState(0);
  const [answers, setAnswers]    = useState<number[]>([]);
  const [selected, setSelected]  = useState<number | null>(null);
  const [results, setResults]    = useState<GradeQuizResponse | null>(null);
  const [grading, setGrading]    = useState(false);
  const [errorMsg, setErrorMsg]  = useState('');
  const [serverChapterName, setServerChapterName] = useState('');

  // Prefer the server's authoritative chapter name (from the chapters table);
  // fall back to the client course lookup, then a generic label.
  const chapterName = serverChapterName || chapter?.name || 'Chapter Quiz';

  // Generate (or re-generate) quiz when component mounts or retakeKey changes
  useEffect(() => {
    if (!chapterId || !user) return;

    setQuizState('loading');
    setCurrentQ(0);
    setAnswers([]);
    setSelected(null);
    setResults(null);
    setErrorMsg('');
    setServerChapterName('');

    void (async () => {
      try {
        const quiz = await generateQuiz(chapterId, user.id);
        if (quiz.questions.length === 0) {
          setErrorMsg('Quiz returned no questions. Please try again.');
          setQuizState('error');
          return;
        }
        setServerChapterName(quiz.chapterName);
        setQuestions(quiz.questions);
        setAnswers(new Array(quiz.questions.length).fill(-1));
        setQuizState('taking');
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to generate quiz');
        setQuizState('error');
      }
    })();
  }, [chapterId, user?.id, retakeKey]);

  const handleNext = async () => {
    if (selected === null) return;

    const newAnswers = [...answers];
    newAnswers[currentQ] = selected;
    setAnswers(newAnswers);
    setSelected(null);

    if (currentQ + 1 < questions.length) {
      setCurrentQ(currentQ + 1);
      return;
    }

    // Last question answered — grade the quiz
    setGrading(true);
    try {
      const result = await gradeQuiz(
        {
          courseId,
          chapterId:   chapterId!,
          chapterName,
          questions:   questions.map((q) => ({
            id:           q.id,
            topic:        q.topic,
            correctIndex: q.correctIndex,
          })),
          studentAnswers: newAnswers,
        },
        user!.id
      );
      setResults(result);
      setQuizState('results');
    } catch {
      setErrorMsg('Grading failed. Your score could not be saved.');
      setQuizState('error');
    } finally {
      setGrading(false);
    }
  };

  // ── Loading state ────────────────────────────────────────────────────────────

  if (quizState === 'loading') {
    return (
      <PageWrapper>
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <div className="w-10 h-10 rounded-2xl bg-brand/20 animate-pulse" />
          <p className="text-[14px] text-ink2">Generating your quiz…</p>
          <p className="text-[12px] text-ink4">Reading the chapter and writing questions</p>
        </div>
      </PageWrapper>
    );
  }

  // ── Error state ──────────────────────────────────────────────────────────────

  if (quizState === 'error') {
    return (
      <PageWrapper>
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-ink4 hover:text-ink text-[13px] mb-6 transition-colors"
        >
          <Icon name="arrow-left" size={14} /> Back
        </button>
        <Card padded className="text-center py-12">
          <Icon name="alert-circle" size={24} className="text-danger mx-auto mb-3" />
          <p className="text-[14px] font-medium text-ink mb-1">Couldn't load quiz</p>
          <p className="text-[13px] text-ink3 mb-5">{errorMsg}</p>
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
            Go back
          </Button>
        </Card>
      </PageWrapper>
    );
  }

  // ── Results state ────────────────────────────────────────────────────────────

  if (quizState === 'results' && results) {
    const pct    = Math.round((results.scored / results.total) * 100);
    const passed = pct >= 60;

    return (
      <PageWrapper>
        <button
          onClick={() => navigate(courseId ? `/courses/${courseId}` : '/courses')}
          className="flex items-center gap-1.5 text-ink4 hover:text-ink text-[13px] mb-6 transition-colors"
        >
          <Icon name="arrow-left" size={14} /> Back to course
        </button>

        <h1 className="text-[20px] font-semibold tracking-tighter2 mb-1">Quiz complete</h1>
        <p className="text-[13px] text-ink3 mb-6">{chapterName}</p>

        <Card padded className="mb-4 text-center py-8">
          <div
            className={`text-[52px] font-bold leading-none mb-2 ${
              passed ? 'text-ok' : 'text-danger'
            }`}
          >
            {results.scored}/{results.total}
          </div>
          <p className={`text-[14px] font-medium ${passed ? 'text-ok' : 'text-danger'}`}>
            {pct}% · {passed ? 'Good work' : 'Needs review'}
          </p>
          <div className="w-full bg-surface rounded-full h-1.5 mt-5">
            <div
              className={`h-1.5 rounded-full transition-all ${passed ? 'bg-ok' : 'bg-danger'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </Card>

        {results.weakTopics.length > 0 && (
          <Card padded className="mb-4">
            <p className="text-[13px] font-medium text-ink mb-3 flex items-center gap-2">
              <Icon name="alert-triangle" size={14} className="text-warning" />
              Topics to revisit
            </p>
            <div className="flex flex-wrap gap-2">
              {results.weakTopics.map((t) => (
                <span
                  key={t}
                  className="px-2.5 py-1 bg-warning/10 border border-warning/20 rounded-lg text-[12px] text-warning"
                >
                  {t}
                </span>
              ))}
            </div>
          </Card>
        )}

        <Card padded className="mb-6">
          <p className="text-[13px] font-medium text-ink mb-2 flex items-center gap-1.5">
            <Icon name="sparkles" size={13} className="text-brand" />
            Advisor note
          </p>
          <p className="text-[13px] text-ink2 leading-relaxed">{results.feedback}</p>
        </Card>

        <div className="flex gap-2">
          <Button
            variant="primary"
            size="md"
            onClick={() => navigate(courseId ? `/courses/${courseId}` : '/courses')}
          >
            Back to course
          </Button>
          <Button
            variant="ghost"
            size="md"
            onClick={() => setRetakeKey((k) => k + 1)}
          >
            Retake quiz
          </Button>
        </div>
      </PageWrapper>
    );
  }

  // ── Taking state ─────────────────────────────────────────────────────────────

  const q       = questions[currentQ];
  const isLast  = currentQ === questions.length - 1;
  const pctDone = (currentQ / questions.length) * 100;

  return (
    <PageWrapper>
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-ink4 hover:text-ink text-[13px] mb-6 transition-colors"
      >
        <Icon name="arrow-left" size={14} /> Back
      </button>

      <div className="flex items-center justify-between mb-2">
        <p className="text-[13px] text-ink3 truncate mr-4">{chapterName}</p>
        <p className="text-[12px] text-ink4 flex-shrink-0">
          {currentQ + 1} / {questions.length}
        </p>
      </div>
      <div className="w-full bg-surface rounded-full h-1 mb-6">
        <div
          className="h-1 rounded-full bg-brand transition-all"
          style={{ width: `${pctDone}%` }}
        />
      </div>

      <Card padded className="mb-4">
        <p className="text-[15px] font-medium text-ink leading-relaxed">{q.question}</p>
      </Card>

      <div className="flex flex-col gap-2 mb-6">
        {q.options.map((opt, idx) => (
          <button
            key={idx}
            onClick={() => setSelected(idx)}
            className={`w-full text-left p-4 rounded-xl border transition-all ${
              selected === idx
                ? 'border-brand bg-brand/10 text-ink'
                : 'border-border bg-elev text-ink2 hover:border-brand/40 hover:bg-brand/5'
            }`}
          >
            <span className="text-[11px] font-bold text-ink4 mr-2">
              {String.fromCharCode(65 + idx)}
            </span>
            <span className="text-[13.5px]">{opt}</span>
          </button>
        ))}
      </div>

      <Button
        variant="primary"
        size="md"
        onClick={() => void handleNext()}
        disabled={selected === null || grading}
      >
        {grading ? 'Grading…' : isLast ? 'Submit Quiz' : 'Next'}
      </Button>
    </PageWrapper>
  );
}
