import { useState, type FormEvent } from 'react';
import { adminApi } from '../api';
import { useAuth } from '../AdminApp';
import { Card, Field, fmtDate, PageHead, useAction } from '../ui';

export default function Account() {
  const { admin, logout } = useAuth();
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const { busy, run } = useAction();

  const change = async (e: FormEvent) => {
    e.preventDefault();
    if (next !== again) return void run(() => Promise.reject(new Error('The new passwords do not match')));
    const ok = await run(() => adminApi.post('/auth/change-password', { currentPassword: cur, newPassword: next }), 'Password changed');
    if (ok) {
      setCur('');
      setNext('');
      setAgain('');
    }
  };

  return (
    <>
      <PageHead title="My account" sub={`${admin.email} · ${admin.role === 'SUPER_ADMIN' ? 'Super admin' : 'Editor'} · last login ${fmtDate(admin.lastLoginAt)}`} />
      <div className="row g-4">
        <div className="col-lg-6">
          <Card title="Change password">
            <form onSubmit={change}>
              <Field label="Current password" htmlFor="cur">
                <input id="cur" type="password" className="form-control" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} required />
              </Field>
              <Field label="New password" htmlFor="new" help="At least 10 characters, with letters and numbers.">
                <input id="new" type="password" className="form-control" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={10} />
              </Field>
              <Field label="Repeat new password" htmlFor="again">
                <input id="again" type="password" className="form-control" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} required />
              </Field>
              <button className="btn btn-success" disabled={busy || !cur || !next}>
                Change password
              </button>
            </form>
          </Card>
        </div>
        <div className="col-lg-6">
          <Card title="Sessions">
            <p>Signed in on another phone or computer you no longer use? Log out from all devices.</p>
            <button
              type="button"
              className="btn btn-outline-danger"
              disabled={busy}
              onClick={async () => {
                if (!confirm('Log out from all devices, including this one?')) return;
                await run(() => adminApi.post('/auth/logout-everywhere'));
                await logout();
              }}
            >
              Log out everywhere
            </button>
          </Card>
        </div>
      </div>
    </>
  );
}
