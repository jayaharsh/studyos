import { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Wordmark } from '../components/layout/Wordmark';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { signUp } from '../lib/auth';

export function SignupPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const result = await signUp(email, password, name);
      if (!result.session) {
        // Supabase requires email confirmation — show holding screen
        setEmailSent(true);
      } else {
        navigate('/onboarding');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed.');
    } finally {
      setLoading(false);
    }
  };

  if (emailSent) {
    return (
      <div className="min-h-screen bg-bg flex flex-col items-center justify-center px-6">
        <div className="w-full max-w-sm fade-up text-center">
          <div className="flex justify-center mb-8">
            <Wordmark size="lg" />
          </div>
          <div className="w-12 h-12 rounded-2xl bg-ok/15 flex items-center justify-center mx-auto mb-4">
            <span className="text-[22px]">📬</span>
          </div>
          <h1 className="text-[20px] font-semibold tracking-tighter2 mb-2">Check your email</h1>
          <p className="text-[13.5px] text-ink3 leading-relaxed">
            We sent a confirmation link to{' '}
            <strong className="text-ink">{email}</strong>. Open it to activate
            your account, then come back and sign in.
          </p>
          <p className="text-[13px] text-ink4 mt-6">
            Already confirmed?{' '}
            <Link to="/login" className="text-brand hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm fade-up">
        <div className="flex justify-center mb-8">
          <Wordmark size="lg" />
        </div>

        <h1 className="text-[22px] font-semibold tracking-tighter2 mb-1">Create your account</h1>
        <p className="text-[13.5px] text-ink3 mb-7">Your AI study advisor is ready to meet you.</p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <Input
            type="text"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            autoComplete="name"
          />
          <Input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
          <Input
            type="password"
            placeholder="Password (min 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            required
          />

          {error && (
            <p className="text-[12.5px] text-danger bg-danger/10 border border-danger/20 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full mt-1"
            disabled={!email.trim() || !password || loading}
          >
            {loading ? 'Creating account…' : 'Create account'}
          </Button>
        </form>

        <p className="text-[13px] text-ink4 text-center mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-brand hover:underline font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
