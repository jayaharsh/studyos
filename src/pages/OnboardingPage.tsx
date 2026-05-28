import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Icon } from '../components/ui/Icon';
import { Button } from '../components/ui/Button';
import { Chip } from '../components/ui/Chip';
import { Input } from '../components/ui/Input';
import { Wordmark } from '../components/layout/Wordmark';
import { useAppStore } from '../store/useAppStore';
import { SUBJECT_LISTS } from '../data/mockData';

function OnboardingProgress({ step, total }: { step: number; total: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} className={`h-1 rounded-full transition-all duration-300 ${i < step ? 'bg-brand w-6' : i === step ? 'bg-brand/60 w-4' : 'bg-white/10 w-3'}`} />
      ))}
    </div>
  );
}

function OnboardingShell({ children, step, total, title, subtitle }: {
  children: React.ReactNode; step: number; total: number; title: string; subtitle?: string;
}) {
  return (
    <div className="min-h-screen bg-bg flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md fade-up">
        <div className="flex items-center justify-between mb-8">
          <Wordmark size="lg" />
          <OnboardingProgress step={step} total={total} />
        </div>
        <h2 className="text-[22px] font-semibold tracking-tighter2 mb-1">{title}</h2>
        {subtitle ? <p className="text-[13.5px] text-ink3 mb-6">{subtitle}</p> : <div className="mb-6" />}
        {children}
      </div>
    </div>
  );
}

const GRADES = ['8', '9', '10', '11', '12'];
const BOARDS = ['CBSE', 'ICSE', 'State', 'IB', 'Cambridge'];

function Step1Grade({ value, onChange, onNext }: { value: string; onChange: (v: string) => void; onNext: () => void }) {
  return (
    <OnboardingShell step={0} total={4} title="What grade are you in?" subtitle="We'll personalise your experience based on your grade.">
      <div className="flex flex-wrap gap-2 mb-8">
        {GRADES.map((g) => <Chip key={g} selected={value === g} onClick={() => onChange(g)}>Grade {g}</Chip>)}
      </div>
      <Button variant="primary" size="lg" className="w-full" disabled={!value} onClick={onNext}>Continue</Button>
    </OnboardingShell>
  );
}

function Step2Board({ value, onChange, onNext, onBack }: { value: string; onChange: (v: string) => void; onNext: () => void; onBack: () => void }) {
  return (
    <OnboardingShell step={1} total={4} title="Which board do you follow?" subtitle="This helps us align with your syllabus.">
      <div className="flex flex-wrap gap-2 mb-8">
        {BOARDS.map((b) => <Chip key={b} selected={value === b} onClick={() => onChange(b)}>{b}</Chip>)}
      </div>
      <div className="flex gap-2">
        <Button variant="ghost" size="lg" className="flex-1" onClick={onBack}>Back</Button>
        <Button variant="primary" size="lg" className="flex-1" disabled={!value} onClick={onNext}>Continue</Button>
      </div>
    </OnboardingShell>
  );
}

function Step3Subjects({ value, onChange, onNext, onBack, grade, board }: {
  value: string[]; onChange: (v: string[]) => void; onNext: () => void; onBack: () => void; grade: string; board: string;
}) {
  const boardKey = board in SUBJECT_LISTS ? board : 'CBSE';
  const gradeKey = grade in (SUBJECT_LISTS[boardKey] ?? {}) ? grade : '11';
  const subjects = SUBJECT_LISTS[boardKey]?.[gradeKey] ?? [];
  const toggle = (s: string) => onChange(value.includes(s) ? value.filter((x) => x !== s) : [...value, s]);

  return (
    <OnboardingShell step={2} total={4} title="Pick your subjects" subtitle="Select all that apply. You can change this later.">
      <div className="flex flex-wrap gap-2 mb-8">
        {subjects.map((s) => <Chip key={s} selected={value.includes(s)} onClick={() => toggle(s)}>{s}</Chip>)}
      </div>
      <div className="flex gap-2">
        <Button variant="ghost" size="lg" className="flex-1" onClick={onBack}>Back</Button>
        <Button variant="primary" size="lg" className="flex-1" disabled={value.length === 0} onClick={onNext}>Continue</Button>
      </div>
    </OnboardingShell>
  );
}

function Step4Profile({ name, onChangeName, onFinish, onBack }: {
  name: string; onChangeName: (v: string) => void; onFinish: () => void; onBack: () => void;
}) {
  return (
    <OnboardingShell step={3} total={4} title="What should we call you?" subtitle="Just a name so the AI tutor can address you properly.">
      <Input placeholder="Your name" value={name} onChange={(e) => onChangeName(e.target.value)} className="mb-8" autoFocus />
      <div className="flex gap-2">
        <Button variant="ghost" size="lg" className="flex-1" onClick={onBack}>Back</Button>
        <Button variant="primary" size="lg" className="flex-1" disabled={!name.trim()} onClick={onFinish}>
          <Icon name="check" size={14} /> Get started
        </Button>
      </div>
    </OnboardingShell>
  );
}

export function OnboardingPage() {
  const navigate = useNavigate();
  const { onboardingComplete, completeOnboarding } = useAppStore((s) => ({
    onboardingComplete: s.onboardingComplete,
    completeOnboarding: s.completeOnboarding,
  }));

  const [step, setStep] = useState(0);
  const [grade, setGrade] = useState('');
  const [board, setBoard] = useState('');
  const [subjects, setSubjects] = useState<string[]>([]);
  const [name, setName] = useState('');

  if (onboardingComplete) return <Navigate to="/" replace />;

  const handleFinish = () => {
    completeOnboarding({
      name: name.trim() || 'Student',
      grade,
      board,
      subjects,
      state: '',
      institution: '',
      course: '',
      studyTimes: [],
      dailyGoal: '',
      exams: [],
    });
    navigate('/');
  };

  if (step === 0) return <Step1Grade value={grade} onChange={setGrade} onNext={() => setStep(1)} />;
  if (step === 1) return <Step2Board value={board} onChange={setBoard} onNext={() => setStep(2)} onBack={() => setStep(0)} />;
  if (step === 2) return <Step3Subjects value={subjects} onChange={setSubjects} onNext={() => setStep(3)} onBack={() => setStep(1)} grade={grade} board={board} />;
  return <Step4Profile name={name} onChangeName={setName} onFinish={handleFinish} onBack={() => setStep(2)} />;
}
