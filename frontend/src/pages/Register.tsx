import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiError } from '../api/client';
import { Field } from '../components/Field';
import { AuthShell } from '../components/AuthShell';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const u = await register(name, email, password);
      navigate(u.role === 'ADMIN' ? '/admin' : '/', { replace: true });
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Create your season pass"
      title={
        <>
          Join <em className="text-accent">the house</em>.
        </>
      }
      subtitle="One account for every concert, match and curtain-up."
      headline={
        <>
          Take your seat <em className="text-accent">for the season</em>.
        </>
      }
      blurb="From stadium finals to opening nights — one account keeps every ticket in your pocket, cancelable up to curtain-up."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5">
        <Field
          label="Full name"
          id="name"
          type="text"
          autoComplete="name"
          required
          minLength={2}
          placeholder="Ada Lovelace"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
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
          autoComplete="new-password"
          required
          minLength={8}
          placeholder="At least 8 characters"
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
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}
