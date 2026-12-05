import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { formatSpecValue, isEmptyDisplay, slugify, type Lang, type SpecText } from '@arka/shared';
import { Icon } from '../../components/Icon';
import { adminApi, useAdminData } from '../api';
import {
  Card,
  countMissing,
  EditLangProvider,
  en,
  ErrorBox,
  Field,
  I18nInput,
  LangTabs,
  Loading,
  MediaPicker,
  PageHead,
  Switch,
  Thumb,
  useAction,
  useUnsavedWarning,
} from '../ui';
import type { BadgeRow, CategoryRow, I18n, MediaRow, PackRow, ProductRow, SpecFieldRow, SpecValueRow } from '../types';
import { SpecInput } from './SpecInput';

interface Form {
  categoryId: number | '';
  slug: string;
  name: I18n;
  alias: I18n;
  tagline: I18n;
  shortDescription: I18n;
  description: I18n;
  seoTitle: I18n;
  seoDescription: I18n;
  accentColor: string;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  showPrice: boolean | null;
  specs: Record<number, Pick<SpecValueRow, 'data' | 'text'>>;
  images: { mediaId: number; media: MediaRow }[];
  packs: PackRow[];
  badgeIds: number[];
}

const EMPTY: Form = {
  categoryId: '',
  slug: '',
  name: {},
  alias: {},
  tagline: {},
  shortDescription: {},
  description: {},
  seoTitle: {},
  seoDescription: {},
  accentColor: '#1f5e2e',
  isFeatured: false,
  isActive: true,
  sortOrder: 999,
  showPrice: null,
  specs: {},
  images: [],
  packs: [{ quantity: 10, unit: 'KG', price: null, mrp: null, isActive: true }],
  badgeIds: [],
};

function fromProduct(p: ProductRow): Form {
  const specs: Form['specs'] = {};
  for (const v of p.specValues || []) specs[v.fieldId] = { data: v.data, text: v.text };
  return {
    categoryId: p.categoryId,
    slug: p.slug,
    name: p.name || {},
    alias: p.alias || {},
    tagline: p.tagline || {},
    shortDescription: p.shortDescription || {},
    description: p.description || {},
    seoTitle: p.seoTitle || {},
    seoDescription: p.seoDescription || {},
    accentColor: p.accentColor,
    isFeatured: p.isFeatured,
    isActive: p.isActive,
    sortOrder: p.sortOrder,
    showPrice: p.showPrice,
    specs,
    images: p.images.map((i) => ({ mediaId: i.mediaId, media: i.media })),
    packs: p.packs.map((k) => ({ ...k, quantity: Number(k.quantity), price: k.price == null ? null : Number(k.price), mrp: k.mrp == null ? null : Number(k.mrp) })),
    badgeIds: (p.badges || []).map((b) => b.badgeId),
  };
}

const clean = (v: I18n) => {
  const o: I18n = {};
  for (const [k, s] of Object.entries(v)) if (typeof s === 'string' && s.trim()) o[k as Lang] = s.trim();
  return o;
};
const cleanOpt = (v: I18n) => (Object.keys(clean(v)).length ? clean(v) : null);

function cleanSpecText(t: Partial<Record<Lang, SpecText>> | null): Partial<Record<Lang, SpecText>> {
  const out: Partial<Record<Lang, SpecText>> = {};
  for (const [l, v] of Object.entries(t || {})) {
    if (!v) continue;
    const c: SpecText = {};
    if (v.text?.trim()) c.text = v.text.trim();
    const items = (v.items || []).map((s) => s.trim()).filter(Boolean);
    if (items.length) c.items = items;
    if (v.qualifier?.trim()) c.qualifier = v.qualifier.trim();
    if (v.note?.trim()) c.note = v.note.trim();
    if (Object.keys(c).length) out[l as Lang] = c;
  }
  return out;
}

const n = (v: number | string | null | undefined): number | null => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));

export default function ProductEdit() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const product = useAdminData<ProductRow>(isNew ? null : `/products/${id}`);
  const cats = useAdminData<CategoryRow[]>('/categories');
  const badges = useAdminData<BadgeRow[]>('/badges');
  const globals = useAdminData<SpecFieldRow[]>('/fields?categoryId=global');
  const settings = useAdminData<{ settings: Record<string, unknown> }>('/settings');
  const [form, setForm] = useState<Form | null>(isNew ? EMPTY : null);
  const [saved, setSaved] = useState<string>(JSON.stringify(EMPTY));
  const [lang, setLang] = useState<Lang>('en');
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [picker, setPicker] = useState(false);
  const { busy, run } = useAction();
  const category = useAdminData<CategoryRow>(form?.categoryId ? `/categories/${form.categoryId}` : null);

  useEffect(() => {
    if (product.data) {
      const f = fromProduct(product.data);
      setForm(f);
      setSaved(JSON.stringify(f));
    }
  }, [product.data]);

  const dirty = !!form && JSON.stringify(form) !== saved;
  useUnsavedWarning(dirty);

  const fields = useMemo(() => [...(category.data?.fields || []), ...(globals.data || [])], [category.data, globals.data]);

  const missing = useMemo(() => {
    if (!form) return {};
    const vals: (I18n | undefined)[] = [form.name, form.alias, form.tagline, form.shortDescription, form.description];
    for (const f of fields) {
      const t = form.specs[f.id]?.text;
      if (!t) continue;
      for (const k of ['text', 'qualifier', 'note'] as const) vals.push({ en: t.en?.[k], te: t.te?.[k], hi: t.hi?.[k] });
      const items = (l: Lang) => (t[l]?.items || []).filter(Boolean).join('|');
      vals.push({ en: items('en'), te: items('te'), hi: items('hi') });
    }
    return countMissing(vals);
  }, [form, fields]);

  if (product.error) return <ErrorBox error={product.error} onRetry={product.reload} />;
  if (!form || !cats.data) return <Loading />;

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));
  const setName = (v: I18n) =>
    setForm((f) => (f ? { ...f, name: v, slug: slugTouched ? f.slug : slugify(v.en || '') } : f));

  const pricesShownGlobally = settings.data?.settings['prices.show'] === true;
  const priceVisible = form.showPrice ?? pricesShownGlobally;

  const save = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!form.categoryId) return void run(() => Promise.reject(new Error('Choose a category')));
    const fieldIds = new Set(fields.map((f) => f.id));
    const specs = fields
      .filter((f) => fieldIds.has(f.id) && form.specs[f.id])
      .map((f) => {
        const v = form.specs[f.id]!;
        const text = cleanSpecText(v.text);
        return { fieldId: f.id, data: v.data || {}, text, type: f.type };
      })
      .filter((s) => {
        const shown = formatSpecValue(s.type, s.data, s.text.en, { lang: 'en' });
        return !isEmptyDisplay(shown) || Object.keys(s.text).length > 0;
      })
      .map(({ type: _t, ...s }) => s);
    const missingRequired = fields.filter((f) => f.isRequired && f.isActive && !specs.some((s) => s.fieldId === f.id));
    if (missingRequired.length) return void run(() => Promise.reject(new Error(`Please fill: ${missingRequired.map((f) => en(f.label)).join(', ')}`)));

    const body = {
      categoryId: Number(form.categoryId),
      slug: form.slug,
      name: { en: '', ...clean(form.name) },
      alias: cleanOpt(form.alias),
      tagline: cleanOpt(form.tagline),
      shortDescription: cleanOpt(form.shortDescription),
      description: cleanOpt(form.description),
      seoTitle: cleanOpt(form.seoTitle),
      seoDescription: cleanOpt(form.seoDescription),
      accentColor: form.accentColor,
      isFeatured: form.isFeatured,
      isActive: form.isActive,
      sortOrder: form.sortOrder,
      showPrice: form.showPrice,
      specs,
      images: form.images.map((im, i) => ({ mediaId: im.mediaId, isPrimary: i === 0 })),
      packs: form.packs
        .filter((p) => n(p.quantity))
        .map((p) => ({ id: p.id, quantity: n(p.quantity)!, unit: p.unit, price: n(p.price), mrp: n(p.mrp), isActive: p.isActive })),
      badgeIds: form.badgeIds,
    };
    const r = await run(() => (isNew ? adminApi.post<ProductRow>('/products', body) : adminApi.put<ProductRow>(`/products/${id}`, body)), 'Product saved');
    if (r) {
      const f = fromProduct(r);
      setForm(f);
      setSaved(JSON.stringify(f));
      if (isNew) navigate(`/admin/products/${r.id}`, { replace: true });
    }
  };

  const catSlug = cats.data.find((c) => c.id === form.categoryId)?.slug;
  const viewUrl = !isNew && catSlug ? `/${lang}/seeds/${catSlug}/${product.data?.slug}` : null;
  const moveImage = (i: number, j: number) => {
    const imgs = [...form.images];
    const [x] = imgs.splice(i, 1);
    imgs.splice(j, 0, x!);
    set('images', imgs);
  };

  return (
    <EditLangProvider value={lang}>
      <form onSubmit={save} noValidate>
        <PageHead
          title={isNew ? 'Add product' : en(form.name) || 'Edit product'}
          sub={
            <Link to="/admin/products" className="small">
              ← All products
            </Link>
          }
        >
          {viewUrl && (
            <a className="btn btn-light" href={viewUrl} target="_blank" rel="noopener">
              <Icon name="eye" size={16} /> View
            </a>
          )}
        </PageHead>

        <div className="adm-sticky">
          <LangTabs value={lang} onChange={setLang} missing={missing} />
          <div className="ms-auto d-flex align-items-center gap-2">
            {dirty && <span className="small text-warning-emphasis d-none d-sm-inline">Unsaved changes</span>}
            <button type="submit" className="btn btn-success" disabled={busy}>
              {busy ? <span className="spinner-border spinner-border-sm" /> : <Icon name="check" size={16} />} Save
            </button>
          </div>
        </div>
        {lang !== 'en' && (
          <div className="alert alert-info py-2 small">
            You are editing the <strong>{lang === 'te' ? 'Telugu' : 'Hindi'}</strong> text. Empty fields show the English text on the website. Numbers, options and images are shared by all languages.
          </div>
        )}

        <div className="row g-4">
          <div className="col-xl-8">
            <Card title="Basic details">
              <div className="row">
                <div className="col-md-6">
                  <Field label="Category" htmlFor="cat" required>
                    <select id="cat" className="form-select" value={form.categoryId} onChange={(e) => set('categoryId', e.target.value ? Number(e.target.value) : '')} required>
                      <option value="">Choose…</option>
                      {cats.data.map((c) => (
                        <option key={c.id} value={c.id}>
                          {en(c.name)}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                <div className="col-md-6">
                  <I18nInput id="name" label="Variety name" value={form.name} onChange={setName} required maxLength={120} placeholder="e.g. RNR 15048" />
                </div>
                <div className="col-md-6">
                  <I18nInput id="alias" label="Also known as" value={form.alias} onChange={(v) => set('alias', v)} maxLength={120} help="Optional, e.g. Telangana Sona" />
                </div>
                <div className="col-md-6">
                  <Field label="Web address (slug)" htmlFor="slug" required help={catSlug ? `/${lang}/seeds/${catSlug}/${form.slug || '…'}` : 'Lowercase letters, numbers and dashes'}>
                    <input
                      id="slug"
                      className="form-control"
                      value={form.slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'));
                      }}
                      required
                    />
                  </Field>
                </div>
              </div>
              <I18nInput id="tagline" label="Tagline" value={form.tagline} onChange={(v) => set('tagline', v)} maxLength={200} help="Short line shown under the name" />
              <I18nInput id="short" label="Short description" value={form.shortDescription} onChange={(v) => set('shortDescription', v)} multiline={2} maxLength={500} help="Shown on product cards and used for Google if no SEO description is set." />
              <I18nInput id="desc" label="Full description" value={form.description} onChange={(v) => set('description', v)} multiline={5} maxLength={10000} />
            </Card>

            <Card title="Specifications" className="mt-4">
              {!form.categoryId ? (
                <p className="text-muted mb-0">Choose a category first – each category has its own list of fields.</p>
              ) : category.loading && !category.data ? (
                <Loading />
              ) : (
                <>
                  {(category.data?.fields || []).map((f) => (
                    <SpecInput key={f.id} field={f} value={form.specs[f.id]} onChange={(v) => set('specs', { ...form.specs, [f.id]: v })} />
                  ))}
                  {!!globals.data?.length && <h3 className="adm-subhead">Extra details (all categories)</h3>}
                  {(globals.data || []).map((f) => (
                    <SpecInput key={f.id} field={f} value={form.specs[f.id]} onChange={(v) => set('specs', { ...form.specs, [f.id]: v })} />
                  ))}
                  <p className="small text-muted mb-0">
                    Need another field? Add it in{' '}
                    <Link to={`/admin/categories/${form.categoryId}`} target="_blank">
                      Categories & fields
                    </Link>
                    , then reload this page.
                  </p>
                </>
              )}
            </Card>

            <Card title="SEO (Google)" className="mt-4">
              <I18nInput id="seoTitle" label="Page title" value={form.seoTitle} onChange={(v) => set('seoTitle', v)} maxLength={160} help="Leave empty to use “Name – Category | Arka Seeds”." />
              <I18nInput id="seoDesc" label="Meta description" value={form.seoDescription} onChange={(v) => set('seoDescription', v)} multiline={2} maxLength={320} help="About 150 characters. Leave empty to use the short description." />
              <div className="adm-serp">
                <div className="adm-serp-title">{form.seoTitle[lang] || `${form.name[lang] || form.name.en || 'Product'} – Arka Seeds`}</div>
                <div className="adm-serp-url">arkaseeds.com › {lang} › seeds › {catSlug || '…'} › {form.slug || '…'}</div>
                <div className="adm-serp-desc">{form.seoDescription[lang] || form.shortDescription[lang] || form.seoDescription.en || form.shortDescription.en || 'Description…'}</div>
              </div>
            </Card>
          </div>

          <div className="col-xl-4">
            <Card title="Visibility">
              <Switch id="active" label="Show on website" checked={form.isActive} onChange={(v) => set('isActive', v)} help="Hidden products are kept but not shown to visitors." />
              <Switch id="featured" label="Feature on home page" checked={form.isFeatured} onChange={(v) => set('isFeatured', v)} />
            </Card>

            <Card title="Images" className="mt-4" actions={<button type="button" className="btn btn-sm btn-outline-success" onClick={() => setPicker(true)}><Icon name="plus" size={14} /> Add</button>}>
              {form.images.length === 0 && <p className="text-muted small">No images. The first image is the main one shown on cards.</p>}
              <div className="adm-image-list">
                {form.images.map((im, i) => (
                  <div key={im.mediaId} className="adm-image-row">
                    <Thumb media={im.media} size={64} />
                    <div className="flex-grow-1 small min-w-0">
                      <div className="text-truncate">{im.media.originalName}</div>
                      {i === 0 ? <span className="badge text-bg-success">Main image</span> : (
                        <button type="button" className="btn btn-link btn-sm p-0" onClick={() => moveImage(i, 0)}>
                          Make main
                        </button>
                      )}
                    </div>
                    <div className="btn-group-vertical btn-group-sm">
                      <button type="button" className="btn btn-light" disabled={i === 0} onClick={() => moveImage(i, i - 1)} aria-label="Move up">↑</button>
                      <button type="button" className="btn btn-light" disabled={i === form.images.length - 1} onClick={() => moveImage(i, i + 1)} aria-label="Move down">↓</button>
                    </div>
                    <button type="button" className="btn btn-sm btn-light text-danger" onClick={() => set('images', form.images.filter((_, k) => k !== i))} aria-label="Remove image">
                      <Icon name="x" size={16} />
                    </button>
                  </div>
                ))}
              </div>
              <MediaPicker
                show={picker}
                multiple
                onClose={() => setPicker(false)}
                onPick={(ms) => set('images', [...form.images, ...ms.filter((m) => !form.images.some((x) => x.mediaId === m.id)).map((m) => ({ mediaId: m.id, media: m }))])}
              />
            </Card>

            <Card title="Pack sizes & prices" className="mt-4">
              <div className={`alert py-2 small ${priceVisible ? 'alert-success' : 'alert-secondary'}`}>
                Prices are {priceVisible ? <strong>shown</strong> : <strong>hidden</strong>} on the website for this product
                {form.showPrice === null && <> (global setting – change in <Link to="/admin/settings#prices">Settings</Link>)</>}.
              </div>
              <Field label="Show price for this product" htmlFor="showPrice">
                <select id="showPrice" className="form-select form-select-sm" value={form.showPrice === null ? '' : String(form.showPrice)} onChange={(e) => set('showPrice', e.target.value === '' ? null : e.target.value === 'true')}>
                  <option value="">Use global setting ({pricesShownGlobally ? 'show' : 'hide'})</option>
                  <option value="true">Always show</option>
                  <option value="false">Always hide</option>
                </select>
              </Field>
              {form.packs.map((p, i) => {
                const upd = (d: Partial<PackRow>) => set('packs', form.packs.map((x, k) => (k === i ? { ...x, ...d } : x)));
                return (
                  <div key={i} className="adm-pack">
                    <div className="input-group input-group-sm">
                      <input className="form-control" inputMode="decimal" aria-label="Pack size" value={p.quantity ?? ''} onChange={(e) => upd({ quantity: e.target.value })} />
                      <select className="form-select" style={{ flex: "0 0 5.75rem", minWidth: "5.75rem" }} aria-label="Unit" value={p.unit} onChange={(e) => upd({ unit: e.target.value as 'KG' | 'G' })}>
                        <option value="KG">kg</option>
                        <option value="G">g</option>
                      </select>
                    </div>
                    <div className="input-group input-group-sm">
                      <span className="input-group-text">₹</span>
                      <input className="form-control" inputMode="decimal" placeholder="Price" aria-label="Price" value={p.price ?? ''} onChange={(e) => upd({ price: e.target.value })} />
                      <input className="form-control" inputMode="decimal" placeholder="MRP" aria-label="MRP (optional, shown struck out)" value={p.mrp ?? ''} onChange={(e) => upd({ mrp: e.target.value })} />
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <div className="form-check form-switch m-0" title="Pack available">
                        <input className="form-check-input" type="checkbox" role="switch" aria-label="Pack available" checked={p.isActive} onChange={(e) => upd({ isActive: e.target.checked })} />
                      </div>
                      <button type="button" className="btn btn-sm btn-light text-danger" onClick={() => set('packs', form.packs.filter((_, k) => k !== i))} aria-label="Remove pack">
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
              <button type="button" className="btn btn-sm btn-outline-success" onClick={() => set('packs', [...form.packs, { quantity: '', unit: 'KG', price: null, mrp: null, isActive: true }])}>
                <Icon name="plus" size={14} /> Add pack size
              </button>
              <div className="form-text">Price and MRP are optional. MRP is shown struck out next to the price.</div>
            </Card>

            <Card title="Badges" className="mt-4" actions={<Link to="/admin/badges" className="small">Manage</Link>}>
              {badges.data?.map((b) => (
                <div className="form-check" key={b.id}>
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id={`badge-${b.id}`}
                    checked={form.badgeIds.includes(b.id)}
                    onChange={(e) => set('badgeIds', e.target.checked ? [...form.badgeIds, b.id] : form.badgeIds.filter((x) => x !== b.id))}
                  />
                  <label className="form-check-label" htmlFor={`badge-${b.id}`}>
                    <Icon name={b.icon} size={14} /> {b.label[lang] || b.label.en}
                  </label>
                </div>
              ))}
            </Card>

            <Card title="Appearance" className="mt-4">
              <Field label="Accent colour" htmlFor="accent" help="Matches the bag colour; used for the label on cards.">
                <div className="d-flex gap-2 align-items-center">
                  <input id="accent" type="color" className="form-control form-control-color" value={form.accentColor} onChange={(e) => set('accentColor', e.target.value)} />
                  <code>{form.accentColor}</code>
                </div>
              </Field>
            </Card>
          </div>
        </div>
      </form>
    </EditLangProvider>
  );
}
