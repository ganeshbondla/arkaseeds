import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import Modal from 'react-bootstrap/Modal';
import { LANGS, type Lang } from '@arka/shared';
import { Icon } from '../components/Icon';
import { adminApi, errorText, useAdminData } from './api';
import type { I18n, MediaRow, Paged } from './types';

export const LANG_NAMES: Record<Lang, string> = { en: 'English', te: 'తెలుగు', hi: 'हिन्दी' };

/* ---------------- Toasts ---------------- */
type Toast = { id: number; kind: 'success' | 'danger' | 'info'; text: string };
const ToastCtx = createContext<(kind: Toast['kind'], text: string) => void>(() => undefined);
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((kind: Toast['kind'], text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'danger' ? 7000 : 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="adm-toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`adm-toast adm-toast-${t.kind}`} role={t.kind === 'danger' ? 'alert' : 'status'}>
            <Icon name={t.kind === 'danger' ? 'alert' : 'check'} size={18} />
            <span style={{ whiteSpace: 'pre-line' }}>{t.text}</span>
            <button type="button" className="btn-close btn-close-white ms-auto" aria-label="Close" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} />
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/** Runs an async action with a busy flag and toasts the result. */
export function useAction() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = useCallback(
    async <T,>(fn: () => Promise<T>, success?: string): Promise<T | undefined> => {
      setBusy(true);
      try {
        const out = await fn();
        if (success) toast('success', success);
        return out;
      } catch (e) {
        toast('danger', errorText(e));
        return undefined;
      } finally {
        setBusy(false);
      }
    },
    [toast],
  );
  return { busy, run };
}

/* ---------------- Basics ---------------- */
export function Loading({ text = 'Loading…' }: { text?: string }) {
  return (
    <div className="d-flex align-items-center gap-2 text-muted py-5 justify-content-center">
      <span className="spinner-border spinner-border-sm" role="status" /> {text}
    </div>
  );
}

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="alert alert-danger d-flex align-items-center gap-3">
      <Icon name="alert" />
      <div className="flex-grow-1" style={{ whiteSpace: 'pre-line' }}>{errorText(error)}</div>
      {onRetry && (
        <button type="button" className="btn btn-sm btn-outline-danger" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function PageHead({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="adm-head">
      <div>
        <h1>{title}</h1>
        {sub && <p className="text-muted mb-0">{sub}</p>}
      </div>
      {children && <div className="d-flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Card({ title, children, actions, className = '' }: { title?: ReactNode; children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <section className={`adm-card ${className}`}>
      {(title || actions) && (
        <div className="adm-card-head">
          {title && <h2>{title}</h2>}
          {actions}
        </div>
      )}
      <div className="adm-card-body">{children}</div>
    </section>
  );
}

export function Switch({ checked, onChange, label, help, id }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; help?: ReactNode; id: string }) {
  return (
    <div className="form-check form-switch mb-2">
      <input className="form-check-input" type="checkbox" role="switch" id={id} checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <label className="form-check-label" htmlFor={id}>
        {label}
      </label>
      {help && <div className="form-text mt-0">{help}</div>}
    </div>
  );
}

export function Field({ label, help, children, htmlFor, required }: { label: ReactNode; help?: ReactNode; children: ReactNode; htmlFor?: string; required?: boolean }) {
  return (
    <div className="mb-3">
      <label className="form-label" htmlFor={htmlFor}>
        {label}
        {required && <span className="text-danger"> *</span>}
      </label>
      {children}
      {help && <div className="form-text">{help}</div>}
    </div>
  );
}

export function StatusPill({ on, onText = 'Visible', offText = 'Hidden' }: { on: boolean; onText?: string; offText?: string }) {
  return <span className={`adm-pill ${on ? 'adm-pill-on' : 'adm-pill-off'}`}>{on ? onText : offText}</span>;
}

/* ---------------- Language editing ---------------- */
/** The language being edited in a form (EN/TE/HI tabs at the top of the form). */
const EditLangCtx = createContext<Lang>('en');
export const useEditLang = () => useContext(EditLangCtx);
export const EditLangProvider = EditLangCtx.Provider;

export function LangTabs({ value, onChange, missing }: { value: Lang; onChange: (l: Lang) => void; missing?: Partial<Record<Lang, number>> }) {
  return (
    <div className="adm-langtabs" role="tablist" aria-label="Editing language">
      {LANGS.map((l) => (
        <button key={l} type="button" role="tab" aria-selected={value === l} className={value === l ? 'active' : ''} onClick={() => onChange(l)}>
          {LANG_NAMES[l]}
          {!!missing?.[l] && (
            <span className="adm-missing" title={`${missing[l]} field(s) not translated – English will be shown`}>
              {missing[l]}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/** Counts fields that have English text but no translation, per language. */
export function countMissing(values: (I18n | null | undefined)[]): Partial<Record<Lang, number>> {
  const out: Partial<Record<Lang, number>> = {};
  for (const v of values) {
    if (!v?.en?.trim()) continue;
    for (const l of ['te', 'hi'] as const) if (!v[l]?.trim()) out[l] = (out[l] || 0) + 1;
  }
  return out;
}

interface I18nInputProps {
  id: string;
  label: ReactNode;
  value: I18n | null | undefined;
  onChange: (v: I18n) => void;
  required?: boolean;
  multiline?: boolean | number;
  help?: ReactNode;
  maxLength?: number;
  placeholder?: string;
}

/** One translatable text input; shows the language chosen in the form's tabs. */
export function I18nInput({ id, label, value, onChange, required, multiline, help, maxLength, placeholder }: I18nInputProps) {
  const lang = useEditLang();
  const v = value || {};
  const text = v[lang] ?? '';
  const english = v.en ?? '';
  const ph = lang !== 'en' && english ? `English: ${english}` : placeholder;
  const props = {
    id: `${id}-${lang}`,
    className: 'form-control',
    value: text,
    maxLength,
    placeholder: ph,
    lang,
    required: required && lang === 'en',
    onChange: (e: { target: { value: string } }) => onChange({ ...v, [lang]: e.target.value }),
  };
  return (
    <Field
      label={
        <>
          {label} <span className="adm-lang-tag">{lang.toUpperCase()}</span>
        </>
      }
      htmlFor={props.id}
      required={required && lang === 'en'}
      help={
        lang !== 'en' && !text && english ? (
          <span className="text-warning-emphasis">Not translated – visitors will see the English text.</span>
        ) : (
          help
        )
      }
    >
      {multiline ? <textarea {...props} rows={typeof multiline === 'number' ? multiline : 3} /> : <input {...props} type="text" />}
    </Field>
  );
}

/* ---------------- Media ---------------- */
export function mediaSrc(m: Pick<MediaRow, 'variants'> | null | undefined, minWidth = 320): string {
  const vs = [...(m?.variants || [])].sort((a, b) => a.w - b.w);
  const v = vs.find((x) => x.w >= minWidth) ?? vs[vs.length - 1];
  return v ? `/uploads/${v.file}` : '';
}

export function Thumb({ media, size = 56, alt = '' }: { media: MediaRow | null | undefined; size?: number; alt?: string }) {
  const src = mediaSrc(media, size * 2);
  return (
    <span className="adm-thumb" style={{ width: size, height: size, background: media?.color || undefined }}>
      {src ? <img src={src} alt={alt} loading="lazy" /> : <Icon name="image" size={size / 2.5} />}
    </span>
  );
}

let capsPromise: Promise<{ serverProcessing: boolean; maxBytes: number }> | null = null;
function capabilities() {
  capsPromise ??= adminApi.get('/media/capabilities');
  return capsPromise;
}

/** Resizes an image in the browser (used when the server has no image library, or a file is too big). */
async function resizeInBrowser(file: File, maxW: number): Promise<{ blob: Blob; width: number; height: number; name: string }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions).catch(() => null);
  if (!bitmap) throw new Error(`Could not read ${file.name}`);
  const scale = Math.min(1, maxW / bitmap.width);
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const toBlob = (type: string, q: number) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, q));
  let blob = await toBlob('image/webp', 0.82);
  let ext = 'webp';
  if (!blob || blob.type !== 'image/webp') {
    blob = await toBlob('image/jpeg', 0.85);
    ext = 'jpg';
  }
  if (!blob) throw new Error('Image conversion failed');
  return { blob, width, height, name: file.name.replace(/\.[^.]+$/, '') + '.' + ext };
}

export async function uploadImages(files: File[], folder: string): Promise<MediaRow[]> {
  const caps = await capabilities();
  const form = new FormData();
  form.append('folder', folder);
  const widths: number[] = [];
  const heights: number[] = [];
  for (const f of files) {
    if (!/^image\/(jpeg|png|webp|gif)$/.test(f.type)) throw new Error(`${f.name}: only JPG, PNG, WebP or GIF images`);
    if (caps.serverProcessing && f.size <= caps.maxBytes) {
      form.append('files', f, f.name);
      widths.push(0);
      heights.push(0);
    } else {
      const r = await resizeInBrowser(f, caps.serverProcessing ? 2400 : 1400);
      form.append('files', r.blob, r.name);
      widths.push(r.width);
      heights.push(r.height);
    }
  }
  form.append('widths', widths.join(','));
  form.append('heights', heights.join(','));
  return adminApi.upload<MediaRow[]>('/media', form);
}

export function UploadButton({ folder, onUploaded, multiple = true, label = 'Upload images', className = 'btn btn-outline-success' }: { folder: string; onUploaded: (m: MediaRow[]) => void; multiple?: boolean; label?: string; className?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const { busy, run } = useAction();
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple={multiple}
        hidden
        onChange={async (e) => {
          const files = [...(e.target.files || [])];
          e.target.value = '';
          if (!files.length) return;
          const out = await run(() => uploadImages(files, folder), `${files.length} image(s) uploaded`);
          if (out) onUploaded(out);
        }}
      />
      <button type="button" className={className} disabled={busy} onClick={() => ref.current?.click()}>
        {busy ? <span className="spinner-border spinner-border-sm" /> : <Icon name="upload" size={16} />} {busy ? 'Uploading…' : label}
      </button>
    </>
  );
}

/** Modal to choose image(s) from the media library, or upload new ones. */
export function MediaPicker({ show, onClose, onPick, multiple = false, folder = 'products' }: { show: boolean; onClose: () => void; onPick: (m: MediaRow[]) => void; multiple?: boolean; folder?: string }) {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<MediaRow[]>([]);
  const { data, loading, error, reload } = useAdminData<Paged<MediaRow>>(show ? `/media?page=${page}&q=${encodeURIComponent(q)}` : null);
  useEffect(() => {
    if (show) setSelected([]);
  }, [show]);
  const toggle = (m: MediaRow) => {
    if (!multiple) {
      onPick([m]);
      onClose();
      return;
    }
    setSelected((s) => (s.some((x) => x.id === m.id) ? s.filter((x) => x.id !== m.id) : [...s, m]));
  };
  const pages = data ? Math.ceil(data.total / data.pageSize) : 1;
  return (
    <Modal show={show} onHide={onClose} size="xl" scrollable>
      <Modal.Header closeButton>
        <Modal.Title>Choose image{multiple ? 's' : ''}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="d-flex flex-wrap gap-2 mb-3">
          <input className="form-control" style={{ maxWidth: 280 }} placeholder="Search file name" value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} />
          <UploadButton
            folder={folder}
            multiple={multiple}
            onUploaded={(ms) => {
              if (!multiple) {
                onPick(ms.slice(0, 1));
                onClose();
                return;
              }
              setSelected((s) => [...s, ...ms]);
              reload();
            }}
          />
        </div>
        {error && <ErrorBox error={error} onRetry={reload} />}
        {loading && !data ? (
          <Loading />
        ) : (
          <div className="adm-media-grid">
            {data?.items.map((m) => {
              const on = selected.some((x) => x.id === m.id);
              return (
                <button type="button" key={m.id} className={`adm-media-item ${on ? 'selected' : ''}`} onClick={() => toggle(m)} title={m.originalName}>
                  <img src={mediaSrc(m, 320)} alt="" loading="lazy" style={{ background: m.color || undefined }} />
                  <span className="adm-media-name">{m.originalName}</span>
                  {on && (
                    <span className="adm-media-check">
                      <Icon name="check" size={16} />
                    </span>
                  )}
                </button>
              );
            })}
            {data && !data.items.length && <p className="text-muted">No images yet – upload one.</p>}
          </div>
        )}
        {pages > 1 && <Pager page={page} pages={pages} onPage={setPage} />}
      </Modal.Body>
      {multiple && (
        <Modal.Footer>
          <span className="me-auto text-muted">{selected.length} selected</span>
          <button type="button" className="btn btn-light" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-success"
            disabled={!selected.length}
            onClick={() => {
              onPick(selected);
              onClose();
            }}
          >
            Add selected
          </button>
        </Modal.Footer>
      )}
    </Modal>
  );
}

/** Single image field: preview + choose/remove. */
export function ImageField({ label, media, onChange, folder, help }: { label: string; media: MediaRow | null | undefined; onChange: (m: MediaRow | null) => void; folder?: string; help?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Field label={label} help={help}>
      <div className="d-flex align-items-center gap-3">
        <Thumb media={media} size={88} />
        <div className="d-flex flex-wrap gap-2">
          <button type="button" className="btn btn-sm btn-outline-success" onClick={() => setOpen(true)}>
            <Icon name="image" size={16} /> {media ? 'Change' : 'Choose image'}
          </button>
          {media && (
            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => onChange(null)}>
              Remove
            </button>
          )}
        </div>
      </div>
      <MediaPicker show={open} onClose={() => setOpen(false)} onPick={(m) => onChange(m[0] ?? null)} folder={folder} />
    </Field>
  );
}

export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav className="d-flex align-items-center gap-2 mt-3" aria-label="Pages">
      <button type="button" className="btn btn-sm btn-light" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        ‹ Prev
      </button>
      <span className="text-muted small">
        Page {page} of {pages}
      </span>
      <button type="button" className="btn btn-sm btn-light" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next ›
      </button>
    </nav>
  );
}

export function fmtDate(s: string | null | undefined, withTime = true): string {
  if (!s) return '–';
  return new Date(s).toLocaleString('en-IN', withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' });
}

export function en(v: I18n | null | undefined): string {
  return v?.en || '';
}

/** Warns before leaving a page with unsaved changes. */
export function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);
}
