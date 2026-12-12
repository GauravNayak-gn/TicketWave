import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiError } from '../api/client';
import { Field } from '../components/Field';
import { AuthShell } from '../components/AuthShell';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const u = await login(email, password);
      // Staff accounts land in the box office console, customers where they came from.
      navigate(u.role === 'ADMIN' ? '/admin' : from, { replace: true });
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Welcome back"
      title={
        <>
          Log in to <em className="text-accent">the box office</em>.
        </>
      }
      subtitle="Pick up where you left off — your events are waiting."
      headline={
        <>
          Sell-out nights begin <em className="text-accent">at the counter</em>.
        </>
      }
      blurb="TicketWave is the box office for concerts, conferences, sports and theatre — search the bill, pick your seats and book in seconds."
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-semibold text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent">
            Create an account
          </Link>
        </>
      }
      aside={
        <div className="rounded-xl border-[1.5px] border-dashed border-ink/30 bg-paper-raised px-4 py-3">
          <p className="eyebrow text-ink-soft">Demo accounts — after running the seed</p>
          <p className="mt-2 font-mono text-xs text-ink-soft">
            <span className="font-semibold text-ink">Admin</span> · admin@ticketwave.dev / Admin@123
          </p>
          <p className="mt-1 font-mono text-xs text-ink-soft">
            <span className="font-semibold text-ink">User</span> · demo@ticketwave.dev / Password123!
          </p>
        </div>
      }
    >
      <form onSubmit={submit} className="space-y-5">
        <Field
          label="Email"
          id="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          label="Password"
          id="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && (
          <p
            className="rounded-lg border-[1.5px] border-danger/40 bg-accent-tint px-3 py-2 text-sm font-medium text-danger"
            role="alert"
          >
            {error}
          </p>
        )}

        <button type="submit" disabled={submitting} className="btn btn-accent w-full">
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </AuthShell>
  );
}
