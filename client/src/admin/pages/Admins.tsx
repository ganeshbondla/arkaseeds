import { useState } from 'react';
import { Icon } from '../../components/Icon';
import { adminApi, useAdminData } from '../api';
import { useAuth } from '../AdminApp';
import { Card, ErrorBox, Field, fmtDate, Loading, PageHead, StatusPill, Switch, useAction } from '../ui';
import type { AdminUser } from '../types';

type Draft = { id?: number; name: string; email: string; role: AdminUser['role']; isActive: boolean; password: string };

export default function Admins() {
  const { admin: me } = useAuth();
  const { data, error, reload } = useAdminData<AdminUser[]>('/admins');
  const [d, setD] = useState<Draft | null>(null);
  const { busy, run } = useAction();
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const save = async () => {
    if (!d) return;
    const ok = d.id
      ? await run(() => adminApi.put(`/admins/${d.id}`, { name: d.name, role: d.role, isActive: d.isActive, password: d.password }), 'Saved')
      : await run(() => adminApi.post('/admins', { name: d.name, email: d.email, role: d.role, password: d.password }), 'Admin added');
    if (ok) {
      setD(null);
      reload();
    }
  };

  return (
    <>
      <PageHead title="Admin users" sub="People who can sign in to this admin panel.">
        <button type="button" className="btn btn-success" onClick={() => setD({ name: '', email: '', role: 'EDITOR', isActive: true, password: '' })}>
          <Icon name="plus" size={16} /> Add admin
        </button>
      </PageHead>
      <div className="row g-4">
        <div className="col-lg-7">
          <div className="adm-table-wrap">
            <table className="table adm-table align-middle">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th className="d-none d-md-table-cell">Last login</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.map((a) => (
                  <tr key={a.id} className={a.isActive ? '' : 'adm-row-muted'}>
                    <td>
                      <div className="fw-semibold">
                        {a.name} {a.id === me.id && <span className="badge text-bg-light">you</span>}
                      </div>
                      <div className="small text-muted">{a.email}</div>
                    </td>
                    <td className="small">
                      {a.role === 'SUPER_ADMIN' ? 'Super admin' : 'Editor'}
                      {!a.isActive && (
                        <div>
                          <StatusPill on={false} offText="Disabled" />
                        </div>
                      )}
                    </td>
                    <td className="small d-none d-md-table-cell">{fmtDate(a.lastLoginAt)}</td>
                    <td className="text-end text-nowrap">
                      <button type="button" className="btn btn-sm btn-light" onClick={() => setD({ ...a, password: '' })} aria-label="Edit">
                        <Icon name="edit" size={16} />
                      </button>
                      {a.id !== me.id && (
                        <button
                          type="button"
                          className="btn btn-sm btn-light text-danger ms-1"
                          aria-label="Delete"
                          onClick={async () => {
                            if (confirm(`Delete admin ${a.name}?`) && (await run(() => adminApi.del(`/admins/${a.id}`), 'Admin deleted'))) reload();
                          }}
                        >
                          <Icon name="trash" size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="small text-muted">Editors can manage products, content, enquiries and settings. Only super admins can manage admin users and delete enquiries.</p>
        </div>
        {d && (
          <div className="col-lg-5">
            <Card title={d.id ? `Edit ${d.name}` : 'New admin'}>
              <Field label="Name" htmlFor="a-name">
                <input id="a-name" className="form-control" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} />
              </Field>
              <Field label="Email" htmlFor="a-email">
                <input id="a-email" type="email" className="form-control" value={d.email} disabled={!!d.id} onChange={(e) => setD({ ...d, email: e.target.value })} />
              </Field>
              <Field label="Role" htmlFor="a-role">
                <select id="a-role" className="form-select" value={d.role} onChange={(e) => setD({ ...d, role: e.target.value as AdminUser['role'] })}>
                  <option value="EDITOR">Editor</option>
                  <option value="SUPER_ADMIN">Super admin</option>
                </select>
              </Field>
              <Field label={d.id ? 'New password (optional)' : 'Password'} htmlFor="a-pass" help="At least 10 characters with letters and numbers.">
                <input id="a-pass" type="password" className="form-control" autoComplete="new-password" value={d.password} onChange={(e) => setD({ ...d, password: e.target.value })} />
              </Field>
              {d.id && d.id !== me.id && <Switch id="a-active" label="Can sign in" checked={d.isActive} onChange={(v) => setD({ ...d, isActive: v })} />}
              <div className="d-flex gap-2">
                <button type="button" className="btn btn-success" disabled={busy || !d.name || (!d.id && (!d.email || !d.password))} onClick={save}>
                  Save
                </button>
                <button type="button" className="btn btn-light" onClick={() => setD(null)}>
                  Cancel
                </button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </>
  );
}
