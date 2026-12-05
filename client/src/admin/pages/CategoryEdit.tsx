import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FIELD_TYPE_INFO, slugify, type Lang } from '@arka/shared';
import { Icon } from '../../components/Icon';
import { adminApi, useAdminData } from '../api';
import { Card, countMissing, EditLangProvider, en, ErrorBox, Field, I18nInput, ImageField, LangTabs, Loading, PageHead, Switch, useAction, useUnsavedWarning } from '../ui';
import type { CategoryRow, I18n, MediaRow, SpecFieldRow } from '../types';
import { FieldEditor } from './FieldEditor';

interface Form {
  slug: string;
  name: I18n;
  sideLabel: I18n;
  description: I18n;
  seoTitle: I18n;
  seoDescription: I18n;
  accentColor: string;
  image: MediaRow | null;
  sortOrder: number;
  isActive: boolean;
}
const EMPTY: Form = { slug: '', name: {}, sideLabel: {}, description: {}, seoTitle: {}, seoDescription: {}, accentColor: '#1f5e2e', image: null, sortOrder: 99, isActive: true };

const opt = (v: I18n) => {
  const o: I18n = {};
  for (const [k, s] of Object.entries(v)) if (s?.trim()) o[k as Lang] = s.trim();
  return Object.keys(o).length ? o : null;
};

function FieldsTable({ categoryId, fields, reload }: { categoryId: number | null; fields: SpecFieldRow[]; reload: () => void }) {
  const [editing, setEditing] = useState<SpecFieldRow | 'new' | null>(null);
  const { busy, run } = useAction();
  const move = async (i: number, dir: -1 | 1) => {
    const ids = fields.map((f) => f.id);
    const j = i + dir;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    if (await run(() => adminApi.put('/fields-order', { ids }))) reload();
  };
  return (
    <>
      <div className="adm-table-wrap">
        <table className="table adm-table align-middle mb-0">
          <thead>
            <tr>
              <th>Field</th>
              <th>Type</th>
              <th className="d-none d-md-table-cell">Shown</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {fields.map((f, i) => (
              <tr key={f.id} className={f.isActive ? '' : 'adm-row-muted'}>
                <td>
                  <button type="button" className="btn btn-link p-0 fw-semibold text-body text-start" onClick={() => setEditing(f)}>
                    {en(f.label)}
                  </button>
                  {f.isRequired && <span className="text-danger"> *</span>}
                  <div className="small text-muted">
                    {f.key} · used by {f._count?.values ?? 0}
                  </div>
                </td>
                <td className="small">
                  {FIELD_TYPE_INFO[f.type].label}
                  {f.options.length > 0 && <div className="text-muted">{f.options.map((o) => en(o.label)).join(', ')}</div>}
                </td>
                <td className="small d-none d-md-table-cell">
                  {!f.isActive ? (
                    <span className="badge text-bg-secondary">Hidden</span>
                  ) : (
                    <div className="d-flex flex-wrap gap-1">
                      {f.showOnCard && <span className="badge text-bg-light">Card</span>}
                      {f.isFilterable && <span className="badge text-bg-light">Filter</span>}
                      {f.isComparable && <span className="badge text-bg-light">Compare</span>}
                    </div>
                  )}
                </td>
                <td className="text-end text-nowrap">
                  <button type="button" className="btn btn-sm btn-light" disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label="Move up">
                    ↑
                  </button>
                  <button type="button" className="btn btn-sm btn-light ms-1" disabled={busy || i === fields.length - 1} onClick={() => move(i, 1)} aria-label="Move down">
                    ↓
                  </button>
                  <button type="button" className="btn btn-sm btn-light ms-1" onClick={() => setEditing(f)} aria-label="Edit">
                    <Icon name="edit" size={16} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-light text-danger ms-1"
                    aria-label="Delete"
                    disabled={busy}
                    onClick={async () => {
                      const n = f._count?.values ?? 0;
                      const msg = n
                        ? `${n} product(s) have a value for "${en(f.label)}". Deleting removes those values too. Hiding the field is safer. Delete anyway?`
                        : `Delete field "${en(f.label)}"?`;
                      if (!confirm(msg)) return;
                      if (await run(() => adminApi.del(`/fields/${f.id}${n ? '?force=1' : ''}`), 'Field deleted')) reload();
                    }}
                  >
                    <Icon name="trash" size={16} />
                  </button>
                </td>
              </tr>
            ))}
            {!fields.length && (
              <tr>
                <td colSpan={4} className="text-muted text-center py-4">
                  No fields yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <button type="button" className="btn btn-outline-success mt-3" onClick={() => setEditing('new')}>
        <Icon name="plus" size={16} /> Add field
      </button>
      <FieldEditor field={editing} categoryId={categoryId} onClose={() => setEditing(null)} onSaved={reload} />
    </>
  );
}

function GlobalFields() {
  const { data, error, reload } = useAdminData<SpecFieldRow[]>('/fields?categoryId=global');
  return (
    <>
      <PageHead title="Fields for all categories" sub={<Link to="/admin/categories">← Categories</Link>} />
      <Card title="Fields shown for every product" actions={<span className="small text-muted">e.g. seed rate, sowing time, video link</span>}>
        {error ? <ErrorBox error={error} onRetry={reload} /> : !data ? <Loading /> : <FieldsTable categoryId={null} fields={data} reload={reload} />}
      </Card>
    </>
  );
}

export default function CategoryEdit() {
  const { id } = useParams();
  if (id === 'global') return <GlobalFields />;
  return <CategoryForm id={id} />;
}

function CategoryForm({ id }: { id?: string }) {
  const isNew = !id;
  const navigate = useNavigate();
  const cat = useAdminData<CategoryRow>(isNew ? null : `/categories/${id}`);
  const [form, setForm] = useState<Form | null>(isNew ? EMPTY : null);
  const [saved, setSaved] = useState(JSON.stringify(EMPTY));
  const [lang, setLang] = useState<Lang>('en');
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const { busy, run } = useAction();

  useEffect(() => {
    const c = cat.data;
    if (!c) return;
    const f: Form = {
      slug: c.slug,
      name: c.name,
      sideLabel: c.sideLabel,
      description: c.description || {},
      seoTitle: c.seoTitle || {},
      seoDescription: c.seoDescription || {},
      accentColor: c.accentColor,
      image: c.image || null,
      sortOrder: c.sortOrder,
      isActive: c.isActive,
    };
    setForm(f);
    setSaved(JSON.stringify(f));
  }, [cat.data]);

  const dirty = !!form && JSON.stringify(form) !== saved;
  useUnsavedWarning(dirty);
  if (cat.error) return <ErrorBox error={cat.error} onRetry={cat.reload} />;
  if (!form) return <Loading />;
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const body = {
      slug: form.slug,
      name: { en: '', ...opt(form.name) },
      sideLabel: { en: '', ...opt(form.sideLabel) },
      description: opt(form.description),
      seoTitle: opt(form.seoTitle),
      seoDescription: opt(form.seoDescription),
      accentColor: form.accentColor,
      imageId: form.image?.id ?? null,
      sortOrder: form.sortOrder,
      isActive: form.isActive,
    };
    const r = await run(() => (isNew ? adminApi.post<CategoryRow>('/categories', body) : adminApi.put<CategoryRow>(`/categories/${id}`, body)), 'Category saved');
    if (r) {
      setSaved(JSON.stringify(form));
      if (isNew) navigate(`/admin/categories/${r.id}`, { replace: true });
      else cat.reload();
    }
  };

  return (
    <EditLangProvider value={lang}>
      <PageHead title={isNew ? 'Add category' : en(form.name)} sub={<Link to="/admin/categories">← Categories</Link>}>
        {!isNew && (
          <a className="btn btn-light" href={`/${lang}/seeds/${cat.data?.slug}`} target="_blank" rel="noopener">
            <Icon name="eye" size={16} /> View
          </a>
        )}
      </PageHead>
      <form onSubmit={save} noValidate>
        <div className="adm-sticky">
          <LangTabs value={lang} onChange={setLang} missing={countMissing([form.name, form.sideLabel, form.description])} />
          <button type="submit" className="btn btn-success ms-auto" disabled={busy}>
            <Icon name="check" size={16} /> Save
          </button>
        </div>
        <div className="row g-4">
          <div className="col-xl-8">
            <Card title="Category details">
              <div className="row">
                <div className="col-md-6">
                  <I18nInput id="c-name" label="Name" required maxLength={120} value={form.name} onChange={(v) => setForm((f) => f && { ...f, name: v, slug: slugTouched ? f.slug : slugify(v.en || '') })} />
                </div>
                <div className="col-md-6">
                  <I18nInput id="c-side" label="Short label" required maxLength={60} value={form.sideLabel} onChange={(v) => set('sideLabel', v)} help="Shown on product cards, e.g. IMPROVED PADDY" />
                </div>
                <div className="col-md-6">
                  <Field label="Web address (slug)" htmlFor="c-slug" required help={`/${lang}/seeds/${form.slug || '…'}`}>
                    <input id="c-slug" className="form-control" value={form.slug} onChange={(e) => (setSlugTouched(true), set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-')))} />
                  </Field>
                </div>
                <div className="col-md-6">
                  <Field label="Accent colour" htmlFor="c-color">
                    <input id="c-color" type="color" className="form-control form-control-color" value={form.accentColor} onChange={(e) => set('accentColor', e.target.value)} />
                  </Field>
                </div>
              </div>
              <I18nInput id="c-desc" label="Description" multiline={3} maxLength={2000} value={form.description} onChange={(v) => set('description', v)} />
              <I18nInput id="c-seot" label="SEO title" maxLength={160} value={form.seoTitle} onChange={(v) => set('seoTitle', v)} />
              <I18nInput id="c-seod" label="SEO description" multiline={2} maxLength={320} value={form.seoDescription} onChange={(v) => set('seoDescription', v)} />
            </Card>
          </div>
          <div className="col-xl-4">
            <Card title="Visibility & image">
              <Switch id="c-active" label="Show on website" checked={form.isActive} onChange={(v) => set('isActive', v)} />
              <ImageField label="Category image" media={form.image} onChange={(m) => set('image', m)} folder="categories" help="Wide photo of the crop, shown on the home page." />
            </Card>
          </div>
        </div>
      </form>
      {!isNew && cat.data && (
        <Card title="Specification fields (template)" className="mt-4" actions={<span className="small text-muted">Products in this category get these inputs</span>}>
          <FieldsTable categoryId={cat.data.id} fields={cat.data.fields || []} reload={cat.reload} />
        </Card>
      )}
      {isNew && <p className="text-muted mt-3">Save the category first, then add its specification fields.</p>}
    </EditLangProvider>
  );
}
