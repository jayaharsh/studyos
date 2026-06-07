import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/ui/Icon';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { SubjectDot } from '../components/ui/SubjectDot';
import { Markdownish } from '../components/ui/Markdownish';
import { PageWrapper } from '../components/layout/PageWrapper';
import { useAuth } from '../contexts/AuthContext';
import { useAppStore } from '../store/useAppStore';
import { sendChat, sendPdf, ChatError } from '../lib/api';
import { fetchMessages, saveMessages } from '../lib/messages';
import { STREAK_COUNT, WEEKLY_HOURS, SYLLABUS_TOTALS } from '../data/mockData';
import type { Session } from '../types';

// ── Types ─────────────────────────────────────────────────────────────────────

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

// ── Sub-components ────────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 px-4 py-3.5">
      {[0, 150, 300].map((delay) => (
        <div
          key={delay}
          className="w-1.5 h-1.5 bg-ink4 rounded-full animate-bounce"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </div>
  );
}

function MessageBubble({ msg }: { msg: ChatMessage }) {
  const isUser = msg.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-3 text-[13.5px] leading-relaxed ${
          isUser
            ? 'bg-brand text-white rounded-br-sm'
            : 'bg-elev border border-border text-ink rounded-bl-sm'
        }`}
      >
        {isUser ? msg.content : <Markdownish text={msg.content} />}
      </div>
    </div>
  );
}

function SessionRow({ session, onStart }: { session: Session; onStart: () => void }) {
  const isDone = session.status === 'done';
  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-border last:border-0">
      <SubjectDot subject={session.subject} size={28} />
      <div className="flex-1 min-w-0">
        <p className={`text-[13px] font-medium truncate ${isDone ? 'line-through text-ink3' : 'text-ink'}`}>
          {session.topic}
        </p>
        <p className="text-[11.5px] text-ink4">{session.time} · {session.durationMin}min</p>
      </div>
      <Badge tone={isDone ? 'ok' : 'brand'} size="xs">{session.status}</Badge>
      {!isDone && (
        <Button variant="primary" size="sm" onClick={onStart}>Start</Button>
      )}
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function openingMessage(name?: string | null): string {
  const hour = new Date().getHours();
  const time = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
  const first = name?.split(' ')[0];
  return first
    ? `Good ${time}, ${first}! What are we working on today?`
    : `Good ${time}! I'm your StudyOS AI. What are we working on today?`;
}

// ── Page ──────────────────────────────────────────────────────────────────────

export function HomePage() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { sessions, startSession } = useAppStore((s) => ({
    sessions: s.sessions,
    startSession: s.startSession,
  }));

  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: openingMessage(profile?.name) },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load persisted conversation on mount.
  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchMessages(user.id).then((history) => {
      if (active && history.length > 0) setMessages(history);
    });
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    // Scroll only the inner messages container — never the whole window.
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading || !user) return;

    const next: ChatMessage[] = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setInput('');
    setLoading(true);

    try {
      const reply = await sendChat(
        next.map((m) => ({ role: m.role, content: m.content })),
        user.id
      );
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
      void saveMessages(user.id, [
        { role: 'user', content: text },
        { role: 'assistant', content: reply },
      ]);
    } catch (err) {
      const code = err instanceof ChatError ? err.code : 'SERVER';
      const detail = err instanceof ChatError ? err.message : '';
      const content =
        code === 'NETWORK'
          ? "Can't reach the AI server. Run `npm run server:dev` in your terminal and try again."
          : code === 'RATE_LIMITED'
          ? "You've hit the rate limit (15 req/min on free tier). Wait a moment and try again."
          : `AI error: ${detail || 'unknown — check server terminal'}`;
      setMessages((prev) => [...prev, { role: 'assistant', content }]);
      void saveMessages(user.id, [{ role: 'user', content: text }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow re-selecting the same file
    if (!file || loading || !user) return;

    const uploadMsg = `📄 Uploaded: ${file.name}`;
    setMessages((prev) => [...prev, { role: 'user', content: uploadMsg }]);
    setLoading(true);
    try {
      const reply = await sendPdf(file, user.id);
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
      void saveMessages(user.id, [
        { role: 'user', content: uploadMsg },
        { role: 'assistant', content: reply },
      ]);
    } catch (err) {
      const code = err instanceof ChatError ? err.code : 'SERVER';
      const detail = err instanceof ChatError ? err.message : '';
      const content =
        code === 'NETWORK'
          ? "Can't reach the AI server. Run `npm run server:dev` in your terminal and try again."
          : code === 'RATE_LIMITED'
          ? "You've hit the rate limit. Wait a moment and try again."
          : `Couldn't process that PDF: ${detail || 'unknown error'}`;
      setMessages((prev) => [...prev, { role: 'assistant', content }]);
    } finally {
      setLoading(false);
    }
  };

  const doneSessions = sessions.filter((s) => s.status === 'done').length;
  const syllabusPct = Math.round((SYLLABUS_TOTALS.done / Math.max(SYLLABUS_TOTALS.total, 1)) * 100);

  return (
    <div>
      {/* ── AI Chat — fills viewport below navbar ── */}
      <div className="h-[calc(100vh-3.5rem)] flex flex-col">
        {/* Messages scroll area */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto">
          <div className="max-w-[760px] mx-auto px-6 py-6 flex flex-col gap-3">
            {messages.map((m, i) => (
              <MessageBubble key={i} msg={m} />
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-elev border border-border rounded-2xl rounded-bl-sm">
                  <TypingIndicator />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Input bar */}
        <div className="flex-shrink-0 border-t border-border bg-bg/80 backdrop-blur-xl">
          <div className="max-w-[760px] mx-auto px-6 py-4">
            <div className="flex items-end gap-2 bg-elev border border-border rounded-2xl px-3 py-3 focus-within:border-brand/40 transition-colors">
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => void handlePdf(e)}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={loading}
                title="Upload a chapter PDF"
                className="flex-shrink-0 w-8 h-8 rounded-xl border border-border flex items-center justify-center text-ink4 hover:text-ink hover:border-brand/40 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
              >
                <Icon name="paperclip" size={15} />
              </button>
              <textarea
                className="flex-1 bg-transparent text-[13.5px] text-ink placeholder:text-ink4 resize-none outline-none max-h-32 leading-relaxed"
                placeholder="Ask anything, or upload a chapter PDF…"
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKey}
              />
              <button
                onClick={() => void send()}
                disabled={!input.trim() || loading}
                className="flex-shrink-0 w-8 h-8 rounded-xl bg-brand flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed hover:bg-brand/90 transition-colors"
              >
                <Icon name="arrow-up" size={15} className="text-white" />
              </button>
            </div>
            <p className="text-[11px] text-ink4 text-center mt-2">
              Enter to send · Shift+Enter for new line · 📎 to upload a chapter PDF
            </p>
          </div>
        </div>
      </div>

      {/* ── Secondary content — scroll down to see ── */}
      <PageWrapper>
        {/* Compact metrics */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <Card padded className="flex items-center gap-3">
            <Icon name="flame" size={16} className="text-ok flex-shrink-0" />
            <div>
              <p className="text-[20px] font-semibold ring-num text-ok leading-none">{STREAK_COUNT}d</p>
              <p className="text-[11px] text-ink4 mt-0.5">Streak</p>
            </div>
          </Card>
          <Card padded className="flex items-center gap-3">
            <Icon name="clock" size={16} className="text-brand flex-shrink-0" />
            <div>
              <p className="text-[20px] font-semibold ring-num text-brand leading-none">{WEEKLY_HOURS.done}h</p>
              <p className="text-[11px] text-ink4 mt-0.5">This week</p>
            </div>
          </Card>
          <Card padded className="flex items-center gap-3">
            <Icon name="check-circle" size={16} className="text-ink3 flex-shrink-0" />
            <div>
              <p className="text-[20px] font-semibold ring-num leading-none">{syllabusPct}%</p>
              <p className="text-[11px] text-ink4 mt-0.5">Syllabus</p>
            </div>
          </Card>
        </div>

        {/* Today's sessions */}
        {sessions.length > 0 && (
          <Card padded>
            <div className="flex items-center justify-between mb-1">
              <p className="text-[13px] font-medium text-ink2">Today's sessions</p>
              <p className="text-[11.5px] text-ink4">{doneSessions}/{sessions.length} done</p>
            </div>
            {sessions.map((s) => (
              <SessionRow
                key={s.id}
                session={s}
                onStart={() => { startSession(s); navigate('/session'); }}
              />
            ))}
          </Card>
        )}
      </PageWrapper>
    </div>
  );
}
