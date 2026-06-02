import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/ui/Icon';
import { Markdownish } from '../components/ui/Markdownish';
import { Wordmark } from '../components/layout/Wordmark';
import { useAuth } from '../contexts/AuthContext';
import { sendChat, ChatError } from '../lib/api';

// ── Types ─────────────────────────────────────────────────────────────────────

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

// ── Opening message (hardcoded — saves an API call on mount) ──────────────────

const OPENING: ChatMessage = {
  role: 'assistant',
  content: "Hey! I'm your StudyOS AI. Let's get you set up in under a minute. What grade are you in?",
};

// ── Sub-components ────────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="bg-elev border border-border rounded-2xl rounded-bl-sm px-4 py-3.5 flex items-center gap-1">
        {[0, 150, 300].map((delay) => (
          <div
            key={delay}
            className="w-1.5 h-1.5 bg-ink4 rounded-full animate-bounce"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </div>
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

// ── Page ──────────────────────────────────────────────────────────────────────

export function OnboardingPage() {
  const navigate = useNavigate();
  const { user, profile, refreshProfile } = useAuth();

  const [messages, setMessages] = useState<ChatMessage[]>([OPENING]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Once the AI calls complete_onboarding and the refreshed profile reflects it,
  // leave the onboarding chat and go to the home screen.
  useEffect(() => {
    if (profile?.onboarding_complete) navigate('/', { replace: true });
  }, [profile?.onboarding_complete, navigate]);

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
        user.id,
        true // isOnboarding — uses dedicated system prompt
      );
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
      // Refresh profile in the background — don't block the UI on it.
      // When complete_onboarding tool fires, this will fetch onboarding_complete = true
      // and OnboardingGuard redirects automatically.
      refreshProfile().catch(console.error);
    } catch (err) {
      const code = err instanceof ChatError ? err.code : 'SERVER';
      const detail = err instanceof ChatError ? err.message : '';
      const content =
        code === 'NETWORK'
          ? "Can't reach the AI server. Run `npm run server:dev` in your terminal and try again."
          : code === 'RATE_LIMITED'
          ? "You've hit the rate limit. Wait a moment and try again."
          : `AI error: ${detail || 'unknown — check server terminal'}`;
      setMessages((prev) => [...prev, { role: 'assistant', content }]);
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

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-border">
        <Wordmark size="lg" />
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[600px] mx-auto px-6 py-6 flex flex-col gap-3">
          {messages.map((m, i) => (
            <MessageBubble key={i} msg={m} />
          ))}
          {loading && <TypingIndicator />}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <div className="flex-shrink-0 border-t border-border bg-bg/80 backdrop-blur-xl">
        <div className="max-w-[600px] mx-auto px-6 py-4">
          <div className="flex items-end gap-3 bg-elev border border-border rounded-2xl px-4 py-3 focus-within:border-brand/40 transition-colors">
            <textarea
              className="flex-1 bg-transparent text-[13.5px] text-ink placeholder:text-ink4 resize-none outline-none max-h-32 leading-relaxed"
              placeholder="Type your answer…"
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              autoFocus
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
            Enter to send · Shift+Enter for new line
          </p>
        </div>
      </div>
    </div>
  );
}
