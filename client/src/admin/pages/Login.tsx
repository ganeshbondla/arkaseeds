import { useState, type FormEvent } from 'react';
import { LogoMark } from '../../components/Logo';
import { adminApi, errorText, useCredit } from '../api';
import { Credit } from '../../components/Credit';
import type { AdminUser } from '../types';

export default function Login({ onLogin }: { onLogin: (a: AdminUser) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const credit = useCredit();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await adminApi.post<{ admin: AdminUser }>('/auth/login', { email, password });
      onLogin(r.admin);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm-login">
      <form className="adm-login-card" onSubmit={submit} noValidate>
        <div className="text-center mb-4">
          <LogoMark size={56} />
          <h1 className="h4 mt-2 mb-0">Arka Seeds Admin</h1>
          <p className="text-muted small mb-0">Sign in to manage the website</p>
        </div>
        {error && (
          <div className="alert alert-danger py-2" role="alert">
            {error}
          </div>
        )}
        <div className="mb-3">
          <label className="form-label" htmlFor="email">
            Email
          </label>
          <input id="email" type="email" className="form-control form-control-lg" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
        </div>
        <div className="mb-4">
          <label className="form-label" htmlFor="password">
            Password
          </label>
          <input id="password" type="password" className="form-control form-control-lg" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button type="submit" className="btn btn-success btn-lg w-100" disabled={busy || !email || !password}>
          {busy ? <span className="spinner-border spinner-border-sm" /> : 'Sign in'}
        </button>
        <p className="text-center mt-4 mb-0 small">
          <a href="/">← Back to website</a>
        </p>
      </form>
      <Credit credit={credit} className="adm-login-credit" />
    </div>
  );
}
