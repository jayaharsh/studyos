import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/ui/Icon';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';
import { Textarea } from '../components/ui/Textarea';
import { Modal } from '../components/ui/Modal';
import { SubjectDot } from '../components/ui/SubjectDot';
import { useAppStore } from '../store/useAppStore';
import { COURSES, SUBJECT_PALETTE } from '../data/mockData';

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function StudySessionPage() {
  const navigate = useNavigate();
  const { activeSession, finishSession, exitSession } = useAppStore((s) => ({
    activeSession: s.activeSession,
    finishSession: s.finishSession,
    exitSession: s.exitSession,
  }));

  const course = COURSES.find((c) => c.name === activeSession?.subject);
  const subject = activeSession?.subject ?? 'General';
  const palette = SUBJECT_PALETTE[subject] ?? { dot: '#7F77DD', soft: 'rgba(127,119,221,0.12)' };

  const totalSecs = (activeSession?.durationMin ?? 45) * 60;
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [notes, setNotes] = useState('');
  const [showFinishModal, setShowFinishModal] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [checkedTopics, setCheckedTopics] = useState<Set<string>>(new Set());
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (paused) return;
    intervalRef.current = setInterval(() => {
      setElapsed((e) => {
        if (e >= totalSecs) { clearInterval(intervalRef.current!); return e; }
        return e + 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current!);
  }, [paused, totalSecs]);

  const pct = Math.min(100, Math.round((elapsed / totalSecs) * 100));
  const remaining = Math.max(0, totalSecs - elapsed);

  const handleFinish = () => {
    if (activeSession) finishSession(activeSession.id, notes);
    navigate('/');
  };

  const handleExit = () => { exitSession(); navigate('/'); };

  const allTopics = course?.chapters.flatMap((ch) => ch.topics) ?? [];

  if (!activeSession) { navigate('/'); return null; }

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      <header className="sticky top-0 z-40 bg-bg/90 backdrop-blur-xl border-b border-border px-6 h-14 flex items-center gap-4">
        <button onClick={() => setShowExitModal(true)} className="text-ink4 hover:text-ink transition-colors">
          <Icon name="x" size={18} />
        </button>
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <SubjectDot subject={subject} size={22} />
          <span className="text-[14px] font-semibold text-ink truncate">{activeSession.topic}</span>
          <span className="text-[11px] text-ink4 flex-shrink-0">{subject}</span>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <span className="text-[13px] ring-num text-ink3 tabular-nums">{formatTime(remaining)} left</span>
          <button
            onClick={() => setPaused((p) => !p)}
            className="w-8 h-8 rounded-lg bg-elev border border-border flex items-center justify-center text-ink4 hover:text-ink transition-colors"
          >
            <Icon name={paused ? 'play' : 'pause'} size={14} />
          </button>
        </div>
      </header>

      <div className="h-1 bg-elev">
        <div className="h-full transition-all duration-1000" style={{ width: `${pct}%`, background: palette.dot }} />
      </div>

      <div className="flex-1 max-w-[800px] mx-auto w-full px-6 py-8 flex flex-col gap-6">
        <div className="flex flex-col items-center gap-2 py-4">
          <div
            className="w-28 h-28 rounded-full flex items-center justify-center border-4 transition-colors"
            style={{ borderColor: paused ? '#3a3a4a' : palette.dot, background: palette.soft }}
          >
            <span className="text-[28px] font-bold ring-num tabular-nums" style={{ color: palette.dot }}>
              {formatTime(elapsed)}
            </span>
          </div>
          <span className="text-[12px] text-ink4">{paused ? 'Paused' : 'Studying...'}</span>
        </div>

        {allTopics.length > 0 && (
          <div className="bg-surface border border-border rounded-2xl p-4">
            <p className="text-[12px] text-ink4 uppercase tracking-wider font-medium mb-3">Topics to cover</p>
            <div className="flex flex-col gap-2">
              {allTopics.slice(0, 8).map((topic) => {
                const checked = checkedTopics.has(topic);
                return (
                  <button
                    key={topic}
                    onClick={() => setCheckedTopics((prev) => {
                      const next = new Set(prev);
                      checked ? next.delete(topic) : next.add(topic);
                      return next;
                    })}
                    className="flex items-center gap-2.5 text-left group"
                  >
                    <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${checked ? 'bg-ok border-ok' : 'border-border group-hover:border-brand'}`}>
                      {checked && <Icon name="check" size={10} className="text-white" />}
                    </div>
                    <span className={`text-[13px] ${checked ? 'line-through text-ink4' : 'text-ink2'}`}>{topic}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="bg-surface border border-border rounded-2xl p-4">
          <p className="text-[12px] text-ink4 uppercase tracking-wider font-medium mb-3">Session notes</p>
          <Textarea
            placeholder="Jot down key concepts, questions, or things to revisit..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={5}
            className="bg-transparent border-none p-0 resize-none w-full text-[13.5px] text-ink2 placeholder:text-ink4 focus:ring-0"
          />
        </div>

        <div className="bg-surface border border-border rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12px] text-ink4">Session progress</span>
            <span className="text-[12px] ring-num text-ink4">{pct}%</span>
          </div>
          <ProgressBar value={pct} tone="brand" />
        </div>
      </div>

      <div className="sticky bottom-0 bg-bg/90 backdrop-blur-xl border-t border-border px-6 py-3 flex items-center justify-between">
        <Button variant="ghost" size="md" onClick={() => setShowExitModal(true)}>Exit session</Button>
        <Button variant="primary" size="md" onClick={() => setShowFinishModal(true)}>
          <Icon name="check" size={14} /> Mark complete
        </Button>
      </div>

      <Modal open={showFinishModal} onClose={() => setShowFinishModal(false)} title="Complete session"
        footer={<>
          <Button variant="ghost" size="sm" onClick={() => setShowFinishModal(false)}>Cancel</Button>
          <Button variant="primary" size="sm" onClick={handleFinish}><Icon name="check" size={13} /> Done</Button>
        </>}
      >
        <p className="text-[13.5px] text-ink3 mb-4">
          Great work! You studied for <strong className="text-ink">{formatTime(elapsed)}</strong>. Any final notes?
        </p>
        <Textarea placeholder="Final notes (optional)..." value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
      </Modal>

      <Modal open={showExitModal} onClose={() => setShowExitModal(false)} title="Exit session?"
        footer={<>
          <Button variant="ghost" size="sm" onClick={() => setShowExitModal(false)}>Keep going</Button>
          <Button variant="danger" size="sm" onClick={handleExit}>Exit</Button>
        </>}
      >
        <p className="text-[13.5px] text-ink3">Your progress won't be saved. Are you sure you want to leave?</p>
      </Modal>
    </div>
  );
}
