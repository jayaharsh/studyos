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
import {
  fetchConversations,
  createConversation,
  deleteConversation,
  type Conversation,
} from '../lib/conversations';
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
        <div key={delay} className="w-1.5 h-1.5 bg-ink4 rounded-full animate-bounce" style={{ animationDelay: `${delay}ms` }} />
      ))}
    </div>
  );
}

function MessageBubble({ msg }: { msg: ChatMessage }) {
  const isUser = msg.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-[13.5px] leading-relaxed ${isUser ? 'bg-brand text-white rounded-br-sm' : 'bg-elev border border-border text-ink rounded-bl-sm'}`}>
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
        <p className={`text-[13px] font-medium truncate ${isDone ? 'line-through text-ink3' : 'text-ink'}`}>{session.topic}</p>
        <p className="text-[11.5px] text-ink4">{session.time} · {session.durationMin}min</p>
      </div>
      <Badge tone={isDone ? 'ok' : 'brand'} size="xs">{session.status}</Badge>
      {!isDone && <Button variant="primary" size="sm" onClick={onStart}>Start</Button>}
    </div>
  );
}

function ConversationList({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
  className = '',
}: {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  className?: string;
}) {
  return (
    <aside className={`w-60 flex-shrink-0 flex flex-col border-r border-border bg-bg ${className}`}>
      <div className="p-3">
        <button
          onClick={onNew}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-brand text-white text-[13px] font-medium hover:bg-brand/90 transition-colors"
        >
          <Icon name="plus" size={15} /> New chat
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-2 pb-2 flex flex-col gap-0.5">
        {conversations.length === 0 ? (
          <p className="text-[12px] text-ink4 text-center px-2 py-4">No conversations yet</p>
        ) : (
          conversations.map((c) => (
            <div
              key={c.id}
              className={`group flex items-center gap-1 rounded-lg pr-1 ${activeId === c.id ? 'bg-brand/15' : 'hover:bg-white/5'}`}
            >
              <button
                onClick={() => onSelect(c.id)}
                className={`flex-1 min-w-0 text-left px-2.5 py-2 text-[13px] truncate ${activeId === c.id ? 'text-brand font-medium' : 'text-ink2'}`}
              >
                {c.title}
              </button>
              <button
                onClick={() => onDelete(c.id)}
                className="opacity-0 group-hover:opacity-100 text-ink4 hover:text-danger p-1 transition-opacity"
                title="Delete conversation"
              >
                <Icon name="trash-2" size={13} />
              </button>
            </div>
          ))
        )}
      </div>
    </aside>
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

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: openingMessage(profile?.name) },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load conversations + the most recent thread on mount.
  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchConversations(user.id).then(async (convs) => {
      if (!active) return;
      setConversations(convs);
      if (convs.length > 0) {
        setActiveId(convs[0].id);
        const msgs = await fetchMessages(convs[0].id);
        if (active && msgs.length > 0) setMessages(msgs);
      }
    });
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

  const newChat = () => {
    setActiveId(null);
    setMessages([{ role: 'assistant', content: openingMessage(profile?.name) }]);
    setInput('');
    setSidebarOpen(false);
  };

  const selectConversation = async (id: string) => {
    setActiveId(id);
    setSidebarOpen(false);
    const msgs = await fetchMessages(id);
    setMessages(msgs.length > 0 ? msgs : [{ role: 'assistant', content: openingMessage(profile?.name) }]);
  };

  const removeConversation = async (id: string) => {
    await deleteConversation(id);
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeId === id) newChat();
  };

  // Ensure there's an active conversation; create one titled from the first message.
  const ensureConversation = async (title: string): Promise<string | null> => {
    if (activeId) return activeId;
    if (!user) return null;
    const conv = await createConversation(user.id, title);
    if (!conv) return null;
    setConversations((prev) => [conv, ...prev]);
    setActiveId(conv.id);
    return conv.id;
  };

  const bumpToTop = (convId: string) => {
    setConversations((prev) => {
      const conv = prev.find((c) => c.id === convId);
      if (!conv) return prev;
      return [{ ...conv, updated_at: new Date().toISOString() }, ...prev.filter((c) => c.id !== convId)];
    });
  };

  const errorMessage = (err: unknown, isPdf = false): string => {
    const code = err instanceof ChatError ? err.code : 'SERVER';
    const detail = err instanceof ChatError ? err.message : '';
    if (code === 'NETWORK') return "Can't reach the AI server. Run `npm run server:dev` in your terminal and try again.";
    if (code === 'RATE_LIMITED') return "You've hit the rate limit. Wait a moment and try again.";
    return isPdf ? `Couldn't process that PDF: ${detail || 'unknown error'}` : `AI error: ${detail || 'unknown — check server terminal'}`;
  };

  const send = async () => {
    const text = input.trim();
    if (!text || loading || !user) return;

    const convId = await ensureConversation(text);
    if (!convId) return;

    const next: ChatMessage[] = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setInput('');
    setLoading(true);

    try {
      const reply = await sendChat(next.map((m) => ({ role: m.role, content: m.content })), user.id);
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
      void saveMessages(user.id, convId, [
        { role: 'user', content: text },
        { role: 'assistant', content: reply },
      ]);
      bumpToTop(convId);
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', content: errorMessage(err) }]);
      void saveMessages(user.id, convId, [{ role: 'user', content: text }]);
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

  const handlePdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || loading || !user) return;

    const convId = await ensureConversation(file.name.replace(/\.pdf$/i, ''));
    if (!convId) return;

    const uploadMsg = `📄 Uploaded: ${file.name}`;
    setMessages((prev) => [...prev, { role: 'user', content: uploadMsg }]);
    setLoading(true);
    try {
      const reply = await sendPdf(file, user.id);
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
      void saveMessages(user.id, convId, [
        { role: 'user', content: uploadMsg },
        { role: 'assistant', content: reply },
      ]);
      bumpToTop(convId);
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', content: errorMessage(err, true) }]);
      void saveMessages(user.id, convId, [{ role: 'user', content: uploadMsg }]);
    } finally {
      setLoading(false);
    }
  };

  const doneSessions = sessions.filter((s) => s.status === 'done').length;
  const syllabusPct = Math.round((SYLLABUS_TOTALS.done / Math.max(SYLLABUS_TOTALS.total, 1)) * 100);

  return (
    <div>
      {/* ── AI Chat — fills viewport below navbar ── */}
      <div className="h-[calc(100vh-3.5rem)] flex">
        {/* Sidebar — desktop */}
        <ConversationList
          className="hidden md:flex"
          conversations={conversations}
          activeId={activeId}
          onSelect={(id) => void selectConversation(id)}
          onNew={newChat}
          onDelete={(id) => void removeConversation(id)}
        />

        {/* Sidebar — mobile overlay */}
        {sidebarOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex">
            <ConversationList
              conversations={conversations}
              activeId={activeId}
              onSelect={(id) => void selectConversation(id)}
              onNew={newChat}
              onDelete={(id) => void removeConversation(id)}
            />
            <div className="flex-1 bg-black/40" onClick={() => setSidebarOpen(false)} />
          </div>
        )}

        {/* Chat column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Mobile chat header */}
          <div className="md:hidden flex items-center gap-2 px-4 h-11 border-b border-border flex-shrink-0">
            <button onClick={() => setSidebarOpen(true)} className="text-ink4 hover:text-ink">
              <Icon name="menu" size={18} />
            </button>
            <span className="text-[13px] text-ink3 flex-1 truncate">
              {conversations.find((c) => c.id === activeId)?.title ?? 'New chat'}
            </span>
            <button onClick={newChat} className="text-ink4 hover:text-ink">
              <Icon name="plus" size={18} />
            </button>
          </div>

          {/* Messages */}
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
                <input ref={fileInputRef} type="file" accept="application/pdf" className="hidden" onChange={(e) => void handlePdf(e)} />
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
      </div>

      {/* ── Secondary content — scroll down to see ── */}
      <PageWrapper>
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

        {sessions.length > 0 && (
          <Card padded>
            <div className="flex items-center justify-between mb-1">
              <p className="text-[13px] font-medium text-ink2">Today's sessions</p>
              <p className="text-[11.5px] text-ink4">{doneSessions}/{sessions.length} done</p>
            </div>
            {sessions.map((s) => (
              <SessionRow key={s.id} session={s} onStart={() => { startSession(s); navigate('/session'); }} />
            ))}
          </Card>
        )}
      </PageWrapper>
    </div>
  );
}
