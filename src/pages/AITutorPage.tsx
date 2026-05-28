import { useState, useRef, useEffect } from 'react';
import { Icon } from '../components/ui/Icon';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { Markdownish } from '../components/ui/Markdownish';
import { useAppStore } from '../store/useAppStore';
import { TUTOR_INITIAL_MESSAGES, TUTOR_HISTORY, QUICK_PROMPTS, mockAIResponse } from '../data/mockData';
import type { MessageRole } from '../types';

interface ChatMessage {
  id: string;
  role: MessageRole;
  text: string;
  timestamp: string;
}

function makeMsg(role: MessageRole, text: string): ChatMessage {
  return {
    id: Math.random().toString(36).slice(2),
    role,
    text,
    timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
  };
}

const INITIAL: ChatMessage[] = TUTOR_INITIAL_MESSAGES.map((m) => makeMsg(m.role, m.text));

function MessageBubble({ msg, name }: { msg: ChatMessage; name: string }) {
  const isUser = msg.role === 'user';
  return (
    <div className={`flex gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {isUser ? (
        <Avatar name={name} size={28} />
      ) : (
        <div className="w-7 h-7 rounded-lg bg-brand/20 flex items-center justify-center flex-shrink-0">
          <Icon name="sparkles" size={14} className="text-brand" />
        </div>
      )}
      <div className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed ${
        isUser ? 'bg-brand text-white rounded-tr-sm' : 'bg-surface border border-border text-ink2 rounded-tl-sm'
      }`}>
        <Markdownish text={msg.text} />
        <span className={`block text-[10px] mt-1 ${isUser ? 'text-white/50' : 'text-ink4'}`}>
          {msg.timestamp}
        </span>
      </div>
    </div>
  );
}

export function AITutorPage() {
  const profile = useAppStore((s) => s.profile);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeHistory, setActiveHistory] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = (text: string) => {
    if (!text.trim() || loading) return;
    setMessages((m) => [...m, makeMsg('user', text.trim())]);
    setInput('');
    setLoading(true);
    setTimeout(() => {
      const reply = mockAIResponse(text, { name: profile?.name });
      setMessages((m) => [...m, makeMsg('tutor', reply)]);
      setLoading(false);
    }, 1200);
  };

  const name = profile?.name ?? 'Student';

  return (
    <div className="flex h-[calc(100vh-56px)]">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 border-r border-border bg-surface flex-shrink-0">
        <div className="px-4 py-3 border-b border-border">
          <p className="text-[12px] text-ink4 uppercase tracking-wider font-medium">History</p>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {TUTOR_HISTORY.map((group) => (
            <div key={group.group}>
              <p className="px-4 py-1.5 text-[10px] text-ink4 uppercase tracking-wider font-medium">
                {group.group}
              </p>
              {group.items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveHistory(item.id)}
                  className={`w-full text-left px-4 py-2 text-[12.5px] transition-colors hover:bg-elev ${
                    activeHistory === item.id ? 'bg-elev text-ink' : 'text-ink3'
                  }`}
                >
                  <p className="truncate">{item.title}</p>
                  <p className="text-[10.5px] text-ink4 mt-0.5 truncate">{item.preview}</p>
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className="p-3 border-t border-border">
          <Button variant="secondary" size="sm" className="w-full"
            onClick={() => { setMessages(INITIAL); setActiveHistory(null); }}>
            <Icon name="plus" size={13} /> New chat
          </Button>
        </div>
      </aside>

      {/* Chat */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="px-6 py-3 border-b border-border flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-brand/20 flex items-center justify-center">
            <Icon name="sparkles" size={14} className="text-brand" />
          </div>
          <div>
            <p className="text-[13.5px] font-semibold text-ink">StudyOS AI Tutor</p>
            <p className="text-[11px] text-ok flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-ok inline-block" /> Online · Knows your syllabus
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-4">
          {messages.map((m) => <MessageBubble key={m.id} msg={m} name={name} />)}
          {loading && (
            <div className="flex gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-brand/20 flex items-center justify-center flex-shrink-0">
                <Icon name="sparkles" size={14} className="text-brand" />
              </div>
              <div className="bg-surface border border-border rounded-2xl rounded-tl-sm px-3.5 py-2.5 flex items-center gap-1.5">
                <span className="typing-dot" />
                <span className="typing-dot" style={{ animationDelay: '0.15s' }} />
                <span className="typing-dot" style={{ animationDelay: '0.3s' }} />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="px-6 pb-2 flex gap-2 overflow-x-auto scrollbar-hide">
          {QUICK_PROMPTS.map((p, i) => (
            <button key={i} onClick={() => sendMessage(p)}
              className="flex-shrink-0 text-[12px] text-ink3 border border-border rounded-lg px-3 py-1.5 hover:border-brand/40 hover:text-ink transition-colors whitespace-nowrap">
              {p}
            </button>
          ))}
        </div>

        <div className="px-6 pb-4 pt-2">
          <div className="flex gap-2 bg-surface border border-border rounded-2xl px-3 py-2 focus-within:border-brand/50 transition-colors">
            <textarea
              className="flex-1 bg-transparent text-[13.5px] text-ink placeholder:text-ink4 outline-none resize-none leading-relaxed"
              placeholder="Ask anything about your syllabus..."
              value={input}
              rows={1}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input); } }}
            />
            <button onClick={() => sendMessage(input)} disabled={!input.trim() || loading}
              className="w-8 h-8 rounded-xl bg-brand flex items-center justify-center text-white disabled:opacity-40 disabled:cursor-not-allowed transition-opacity flex-shrink-0 self-end">
              <Icon name="arrow-up" size={15} />
            </button>
          </div>
          <p className="text-[10.5px] text-ink4 text-center mt-1.5">AI can make mistakes — verify important information.</p>
        </div>
      </div>
    </div>
  );
}
