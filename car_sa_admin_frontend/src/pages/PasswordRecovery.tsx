import { type FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import logo from '../assets/carsa.png';
import api from '../services/api';

const fieldClass = 'mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-[#2F4858]';

export default function PasswordRecovery() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [reset, setReset] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || done) return;
    if (reset && password !== confirmation) {
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const response = reset
        ? await api.resetPassword(email.trim(), code, password)
        : await api.requestPasswordReset(email.trim());
      if (response.error) {
        setError(response.error);
        return;
      }
      if (reset) {
        setDone(true);
        setCode('');
        setPassword('');
        setConfirmation('');
      } else {
        setReset(true);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#edf3f7] px-4 py-10">
      <section className="w-full max-w-md rounded-2xl bg-white p-6 shadow sm:p-8">
        <img src={logo} alt="CarSa" className="mx-auto mb-5 h-14 w-auto" />
        <h1 className="text-2xl font-semibold text-[#2F4858]">
          {reset ? 'Choose a new password' : 'Forgot your password?'}
        </h1>
        {done ? (
          <p role="status" className="mt-4 text-[#2F4858]">
            Your password has been reset. You can now sign in with your new password.
          </p>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-4">
            {reset ? (
              <>
                <p className="text-sm text-[#2F4858]">
                  If an account exists for {email.trim()}, we sent a six-digit code. Check your inbox and spam folder.
                  Wait at least one minute before requesting another code.
                </p>
                <label className="block text-sm font-medium text-[#2F4858]">
                  Email code
                  <input className={fieldClass} inputMode="numeric" pattern="[0-9]{6}" maxLength={6}
                    required autoComplete="one-time-code" disabled={busy} value={code}
                    onChange={(event) => setCode(event.target.value)} />
                </label>
                <label className="block text-sm font-medium text-[#2F4858]">
                  New password (at least 8 characters)
                  <input className={fieldClass} type="password" required minLength={8} autoComplete="new-password"
                    disabled={busy} value={password} onChange={(event) => setPassword(event.target.value)} />
                </label>
                <label className="block text-sm font-medium text-[#2F4858]">
                  Confirm new password
                  <input className={fieldClass} type="password" required autoComplete="new-password"
                    disabled={busy} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
                </label>
              </>
            ) : (
              <label className="block text-sm font-medium text-[#2F4858]">
                Account email address
                <input className={fieldClass} type="email" required maxLength={254} autoComplete="email"
                  disabled={busy} value={email} onChange={(event) => setEmail(event.target.value)} />
              </label>
            )}
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
            <button type="submit" disabled={busy}
              className="w-full rounded-lg bg-[#2F4858] px-4 py-3 font-semibold text-white disabled:opacity-60">
              {busy ? 'Please wait…' : reset ? 'Reset password' : 'Send reset code'}
            </button>
            {reset && (
              <button type="button" disabled={busy} className="text-sm text-[#2F4858] underline"
                onClick={() => { setReset(false); setCode(''); setPassword(''); setConfirmation(''); setError(''); }}>
                Request another code
              </button>
            )}
          </form>
        )}
        <Link to="/login" className="mt-6 inline-block text-sm text-[#2F4858] underline underline-offset-4">
          Back to web sign-in
        </Link>
      </section>
    </main>
  );
}
