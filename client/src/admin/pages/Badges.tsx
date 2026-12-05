import { useState } from 'react';
import { type Lang } from '@arka/shared';
import { Icon } from '../../components/Icon';
import { adminApi, useAdminData } from '../api';
import { Card, EditLangProvider, en, ErrorBox, Field, I18nInput, LangTabs, Loading, PageHead, useAction } from '../ui';
import type { BadgeRow } from '../types';

const ICONS = ['leaf', 'sprout', 'seed', 'shield', 'trending', 'star', 'check', 'calendar', 'clock', 'globe', 'factory'];

export default function Badges() {
  const { data, error, reload } = useAdminData<BadgeRow[]>('/badges');
  const [edit, setEdit] = useState<Partial<BadgeRow> | null>(null);
  const [lang, setLang] = useState<Lang>('en');
  const { busy, run } = useAction();
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const save = async () => {
    if (!edit) return;
    const body = { key: edit.key, label: { en: '', ...edit.label }, icon: edit.icon || 'leaf', sortOrder: edit.sortOrder ?? data.length };
    const ok = await run(() => (edit.id ? adminApi.put(`/badges/${edit.id}`, body) : adminApi.post('/badges', body)), 'Badge saved');
    if (ok) {
      setEdit(null);
      reload();
    }
  };

  return (
    <>
      <PageHead title="Badges" sub="Small highlights shown on products, e.g. “High Yield”, “Disease Resistant”.">
        <button type="button" className="btn btn-success" onClick={() => (setLang('en'), setEdit({ label: {}, icon: 'leaf', key: '' }))}>
          <Icon name="plus" size={16} /> Add badge
        </button>
      </PageHead>
      <div className="row g-4">
        <div className="col-lg-7">
          <Card>
            <ul className="list-group list-group-flush">
              {data.map((b) => (
                <li key={b.id} className="list-group-item d-flex align-items-center gap-3 px-0">
                  <span className="adm-badge-icon">
                    <Icon name={b.icon} size={18} />
                  </span>
                  <div className="flex-grow-1">
                    <div className="fw-semibold">{en(b.label)}</div>
                    <div className="small text-muted">
                      {b.label.te} · {b.label.hi}
                    </div>
                  </div>
                  <button type="button" className="btn btn-sm btn-light" onClick={() => (setLang('en'), setEdit({ ...b }))} aria-label="Edit">
                    <Icon name="edit" size={16} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-light text-danger"
                    aria-label="Delete"
                    onClick={async () => {
                      if (confirm(`Delete badge "${en(b.label)}"? It is removed from all products.`) && (await run(() => adminApi.del(`/badges/${b.id}`), 'Badge deleted'))) reload();
                    }}
                  >
                    <Icon name="trash" size={16} />
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        {edit && (
          <div className="col-lg-5">
            <EditLangProvider value={lang}>
              <Card title={edit.id ? 'Edit badge' : 'New badge'}>
                <div className="mb-3">
                  <LangTabs value={lang} onChange={setLang} />
                </div>
                <I18nInput id="b-label" label="Label" required maxLength={60} value={edit.label} onChange={(v) => setEdit({ ...edit, label: v, key: edit.id ? edit.key : (v.en || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') })} />
                <Field label="Icon">
                  <div className="d-flex flex-wrap gap-2">
                    {ICONS.map((i) => (
                      <button type="button" key={i} className={`btn btn-sm ${edit.icon === i ? 'btn-success' : 'btn-light'}`} onClick={() => setEdit({ ...edit, icon: i })} aria-label={i} aria-pressed={edit.icon === i}>
                        <Icon name={i} size={18} />
                      </button>
                    ))}
                  </div>
                </Field>
                <div className="d-flex gap-2">
                  <button type="button" className="btn btn-success" disabled={busy || !edit.label?.en} onClick={save}>
                    Save
                  </button>
                  <button type="button" className="btn btn-light" onClick={() => setEdit(null)}>
                    Cancel
                  </button>
                </div>
              </Card>
            </EditLangProvider>
          </div>
        )}
      </div>
    </>
  );
}
