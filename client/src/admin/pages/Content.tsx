import { useEffect, useState } from 'react';
import { type Lang } from '@arka/shared';
import { Icon } from '../../components/Icon';
import { adminApi, useAdminData } from '../api';
import { Card, EditLangProvider, ErrorBox, Field, I18nInput, ImageField, LangTabs, Loading, PageHead, Switch, useAction, useUnsavedWarning } from '../ui';
import type { I18n, MediaRow } from '../types';

interface Block {
  key: string;
  type: string;
  data: Record<string, unknown>;
  isActive: boolean;
}

const BLOCK_INFO: Record<string, { title: string; help: string }> = {
  'home.hero': { title: 'Home – top banner', help: 'Big heading, text, buttons and background photo at the top of the home page.' },
  'home.why': { title: 'Home – why choose us', help: 'The feature boxes on the home page.' },
  'home.facility': { title: 'Home – our facility', help: 'Text and photo about the processing facility.' },
  'home.cta': { title: 'Home – bottom call to action', help: 'The green box asking visitors to contact you.' },
  'about.page': { title: 'About us page', help: 'Text and sections on the About page.' },
  footer: { title: 'Footer', help: 'Short text at the bottom of every page.' },
};

const LABELS: Record<string, string> = {
  eyebrow: 'Small text above heading',
  title: 'Heading',
  subtitle: 'Text under heading',
  ctaPrimary: 'Main button text',
  ctaSecondary: 'Second button text',
  text: 'Text',
  intro: 'Introduction',
  items: 'Boxes',
  sections: 'Sections',
  icon: 'Icon',
};
const ICONS = ['trending', 'shield', 'seed', 'calendar', 'leaf', 'sprout', 'star', 'check', 'factory', 'globe', 'clock', 'users'];

const isI18n = (v: unknown): v is I18n => !!v && typeof v === 'object' && !Array.isArray(v) && 'en' in (v as object);
const label = (k: string) => LABELS[k] || k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

function blank(v: unknown): unknown {
  if (isI18n(v)) return { en: '', te: '', hi: '' };
  if (Array.isArray(v)) return [];
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blank(x)]));
  if (typeof v === 'number') return null;
  return typeof v === 'string' ? (v === '' ? '' : v) : null;
}

function MediaById({ id, label: l, onChange }: { id: number | null; label: string; onChange: (id: number | null) => void }) {
  const [media, setMedia] = useState<MediaRow | null>(null);
  useEffect(() => {
    if (!id) return setMedia(null);
    if (media?.id === id) return;
    adminApi.get<MediaRow>(`/media/${id}`).then(setMedia, () => setMedia(null));
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <ImageField
      label={l}
      media={media}
      folder="content"
      onChange={(m) => {
        setMedia(m);
        onChange(m?.id ?? null);
      }}
    />
  );
}

/** Renders inputs for any content block shape: translatable texts, images (…MediaId), icons and lists of items. */
function ObjectEditor({ value, onChange, path }: { value: Record<string, unknown>; onChange: (v: Record<string, unknown>) => void; path: string }) {
  return (
    <>
      {Object.entries(value).map(([k, v]) => {
        const id = `${path}-${k}`;
        const set = (x: unknown) => onChange({ ...value, [k]: x });
        if (k.endsWith('MediaId')) return <MediaById key={k} id={(v as number) || null} label={label(k.replace(/MediaId$/, '')) + ' image'} onChange={set} />;
        if (isI18n(v)) {
          const long = ['subtitle', 'text', 'intro'].includes(k) || (v.en || '').length > 90;
          return <I18nInput key={k} id={id} label={label(k)} value={v} onChange={set} multiline={long ? 3 : false} />;
        }
        if (k === 'icon' && typeof v === 'string')
          return (
            <Field key={k} label="Icon">
              <div className="d-flex flex-wrap gap-1">
                {ICONS.map((i) => (
                  <button type="button" key={i} className={`btn btn-sm ${v === i ? 'btn-success' : 'btn-light'}`} onClick={() => set(i)} aria-label={i} aria-pressed={v === i}>
                    <Icon name={i} size={16} />
                  </button>
                ))}
              </div>
            </Field>
          );
        if (Array.isArray(v)) {
          const items = v as Record<string, unknown>[];
          const template = items[0] ? (blank(items[0]) as Record<string, unknown>) : { title: { en: '' }, text: { en: '' } };
          return (
            <div key={k} className="mb-3">
              <div className="form-label">{label(k)}</div>
              {items.map((it, i) => (
                <div key={i} className="adm-content-item">
                  <div className="d-flex align-items-center mb-2">
                    <strong className="small text-muted">#{i + 1}</strong>
                    <div className="ms-auto btn-group btn-group-sm">
                      <button type="button" className="btn btn-light" disabled={i === 0} onClick={() => { const a = [...items]; [a[i - 1], a[i]] = [a[i]!, a[i - 1]!]; set(a); }} aria-label="Move up">↑</button>
                      <button type="button" className="btn btn-light" disabled={i === items.length - 1} onClick={() => { const a = [...items]; [a[i + 1], a[i]] = [a[i]!, a[i + 1]!]; set(a); }} aria-label="Move down">↓</button>
                      <button type="button" className="btn btn-light text-danger" onClick={() => set(items.filter((_, j) => j !== i))} aria-label="Remove">
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                  </div>
                  <ObjectEditor value={it} path={`${id}-${i}`} onChange={(x) => set(items.map((y, j) => (j === i ? x : y)))} />
                </div>
              ))}
              <button type="button" className="btn btn-sm btn-outline-success" onClick={() => set([...items, template])}>
                <Icon name="plus" size={14} /> Add
              </button>
            </div>
          );
        }
        return null;
      })}
    </>
  );
}

function BlockEditor({ block, onSaved }: { block: Block; onSaved: (b: Block) => void }) {
  const [data, setData] = useState(block.data);
  const [active, setActive] = useState(block.isActive);
  const [lang, setLang] = useState<Lang>('en');
  const { busy, run } = useAction();
  const dirty = JSON.stringify(data) !== JSON.stringify(block.data) || active !== block.isActive;
  useUnsavedWarning(dirty);
  const info = BLOCK_INFO[block.key];
  return (
    <EditLangProvider value={lang}>
      <Card
        title={info?.title || block.key}
        actions={
          <button
            type="button"
            className="btn btn-sm btn-success"
            disabled={busy || !dirty}
            onClick={async () => {
              const r = await run(() => adminApi.put<Block>(`/content/${block.key}`, { type: block.type, data, isActive: active }), 'Saved – the website is updated');
              if (r) onSaved(r);
            }}
          >
            <Icon name="check" size={14} /> Save
          </button>
        }
      >
        {info && <p className="text-muted small">{info.help}</p>}
        <div className="mb-3">
          <LangTabs value={lang} onChange={setLang} />
        </div>
        {block.key !== 'footer' && <Switch id={`${block.key}-active`} label="Show this section" checked={active} onChange={setActive} />}
        <ObjectEditor value={data} onChange={setData} path={block.key} />
      </Card>
    </EditLangProvider>
  );
}

export default function Content() {
  const { data, setData, error, reload } = useAdminData<Block[]>('/content');
  const [sel, setSel] = useState<string>('home.hero');
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return <Loading />;
  const block = data.find((b) => b.key === sel) || data[0];
  return (
    <>
      <PageHead title="Page content" sub="Edit the text and photos of the home page, About page and footer." />
      <div className="row g-4">
        <div className="col-lg-3">
          <div className="list-group">
            {data.map((b) => (
              <button key={b.key} type="button" className={`list-group-item list-group-item-action ${b.key === block?.key ? 'active' : ''}`} onClick={() => setSel(b.key)}>
                {BLOCK_INFO[b.key]?.title || b.key}
                {!b.isActive && <span className="badge text-bg-secondary ms-2">hidden</span>}
              </button>
            ))}
          </div>
        </div>
        <div className="col-lg-9">{block && <BlockEditor key={block.key} block={block} onSaved={(b) => setData(data.map((x) => (x.key === b.key ? b : x)))} />}</div>
      </div>
    </>
  );
}
