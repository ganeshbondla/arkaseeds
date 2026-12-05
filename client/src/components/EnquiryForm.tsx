import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from '../i18n';
import { useLocation } from 'react-router-dom';
import { validateEnquiry, type EnquiryResultDTO, type ProductCardDTO } from '@arka/shared';
import { apiFetch, ApiError, useApi } from '../lib/api';
import { api, useLang } from '../lib/lang';
import { Icon } from './Icon';

interface Props {
  initialProductIds?: number[];
  onDone?: () => void;
  compact?: boolean;
}

type Errors = Partial<Record<string, string>>;

const isTouch = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

export function EnquiryForm({ initialProductIds = [], compact = false }: Props) {
  const lang = useLang();
  const { t } = useTranslation();
  const location = useLocation();
  const { data: products } = useApi<{ items: ProductCardDTO[] }>(api('/products', lang));
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    village: '',
    district: '',
    state: t('form.defaultState'),
    quantity: '',
    message: '',
    website: '',
  });
  const [productIds, setProductIds] = useState<number[]>(initialProductIds);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [result, setResult] = useState<EnquiryResultDTO | null>(null);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    setProductIds(initialProductIds);
  }, [initialProductIds.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  const grouped = useMemo(() => {
    const m = new Map<string, ProductCardDTO[]>();
    for (const p of products?.items ?? []) m.set(p.categoryName, [...(m.get(p.categoryName) ?? []), p]);
    return [...m.entries()];
  }, [products]);

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const payload = { ...form, productIds, lang, sourceUrl: location.pathname + location.search };
    const invalid = validateEnquiry(payload);
    if (Object.keys(invalid).length) {
      const errs: Errors = {};
      for (const [k, m] of Object.entries(invalid)) errs[k] = t(`form.${m}`, { defaultValue: m });
      setErrors(errs);
      const first = document.getElementById(`enq-${Object.keys(errs)[0]}`);
      first?.focus();
      return;
    }
    // Desktop: open the WhatsApp tab now (inside the click) so pop-up blockers allow it.
    const popup = !isTouch() ? window.open('about:blank', '_blank') : null;
    setStatus('sending');
    setServerError('');
    try {
      const r = await apiFetch<EnquiryResultDTO>('/api/v1/enquiries', { method: 'POST', json: payload });
      setResult(r);
      setStatus('done');
      if (popup && !popup.closed) {
        popup.opener = null;
        popup.location.href = r.whatsappUrl;
      } else if (isTouch()) {
        window.location.href = r.whatsappUrl;
      }
    } catch (err) {
      popup?.close();
      setStatus('error');
      if (err instanceof ApiError && Array.isArray(err.details)) {
        const errs: Errors = {};
        for (const d of err.details as { path: string; message: string }[]) errs[d.path] = t(`form.${d.message}`, { defaultValue: d.message });
        setErrors(errs);
      }
      setServerError(err instanceof ApiError && err.status === 429 ? err.message : t('form.error'));
    }
  }

  if (status === 'done' && result) {
    return (
      <div className="text-center py-3" role="status" aria-live="polite">
        <div className="mx-auto mb-3 rounded-circle d-grid" style={{ width: 64, height: 64, placeItems: 'center', background: 'rgba(46,125,50,.12)', color: '#2e7d32' }}>
          <Icon name="check" size={34} />
        </div>
        <h3 className="h4">{t('form.successTitle', { name: form.name })}</h3>
        <p className="text-secondary">{t('form.successText')}</p>
        <a href={result.whatsappUrl} target="_blank" rel="noopener" className="btn btn-whatsapp btn-lg btn-icon">
          <Icon name="whatsapp" /> {t('form.sendWhatsApp')}
        </a>
        <p className="small text-secondary mt-2 mb-0">{t('form.whatsappHint')}</p>
      </div>
    );
  }

  const field = (k: keyof typeof form, label: string, props: Record<string, unknown> = {}, optional = false) => (
    <div className={props.col as string}>
      <label htmlFor={`enq-${k}`} className="form-label fw-semibold">
        {label} {optional && <span className="opt">({t('form.optional')})</span>}
      </label>
      <input
        id={`enq-${k}`}
        className={`form-control ${errors[k] ? 'is-invalid' : ''}`}
        value={form[k]}
        onChange={set(k)}
        aria-invalid={!!errors[k]}
        aria-describedby={errors[k] ? `enq-${k}-err` : undefined}
        {...(({ col: _c, ...p }) => p)(props)}
      />
      {errors[k] && (
        <div id={`enq-${k}-err`} className="invalid-feedback">
          {errors[k]}
        </div>
      )}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate>
      <div className="row g-3">
        {field('name', t('form.name'), { col: 'col-sm-6', autoComplete: 'name', required: true, maxLength: 120 })}
        {field('phone', t('form.phone'), { col: 'col-sm-6', type: 'tel', inputMode: 'tel', autoComplete: 'tel', required: true, maxLength: 16, placeholder: '98xxxxxxxx' })}
        {field('village', t('form.village'), { col: 'col-sm-6', autoComplete: 'address-level3', maxLength: 120 }, true)}
        {field('district', t('form.district'), { col: 'col-sm-6', autoComplete: 'address-level2', maxLength: 120 }, true)}
        {!compact && field('state', t('form.state'), { col: 'col-sm-6', autoComplete: 'address-level1', maxLength: 80 }, true)}
        {field('email', t('form.email'), { col: compact ? 'col-12' : 'col-sm-6', type: 'email', autoComplete: 'email', maxLength: 160 }, true)}
        <div className="col-12">
          <fieldset>
            <legend className="form-label fw-semibold fs-6 mb-1">
              {t('form.products')} <span className="opt">({t('form.optional')})</span>
            </legend>
            <div className="border rounded-3 p-2" style={{ maxHeight: 170, overflowY: 'auto' }}>
              {grouped.map(([cat, items]) => (
                <div key={cat} className="mb-1">
                  <div className="small text-secondary fw-semibold px-1">{cat}</div>
                  <div className="d-flex flex-wrap gap-1 py-1">
                    {items.map((p) => {
                      const on = productIds.includes(p.id);
                      return (
                        <button
                          type="button"
                          key={p.id}
                          className="chip py-1"
                          aria-pressed={on}
                          onClick={() => setProductIds((ids) => (on ? ids.filter((i) => i !== p.id) : [...ids, p.id].slice(0, 10)))}
                        >
                          {on && <Icon name="check" size={14} />} {p.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              {!products && <div className="skeleton" style={{ height: 60 }} />}
            </div>
          </fieldset>
        </div>
        {field('quantity', t('form.quantity'), { col: 'col-sm-6', placeholder: t('form.quantityPlaceholder'), maxLength: 60 }, true)}
        <div className="col-12">
          <label htmlFor="enq-message" className="form-label fw-semibold">
            {t('form.message')} <span className="opt">({t('form.optional')})</span>
          </label>
          <textarea id="enq-message" className="form-control" rows={compact ? 2 : 3} value={form.message} onChange={set('message')} maxLength={2000} />
        </div>
        {/* honeypot for bots – hidden from people and screen readers */}
        <div aria-hidden="true" style={{ position: 'absolute', left: '-5000px' }}>
          <label>
            Website <input tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
          </label>
        </div>
        {serverError && (
          <div className="col-12">
            <div className="alert alert-danger mb-0" role="alert">
              {serverError}
            </div>
          </div>
        )}
        <div className="col-12 d-grid">
          <button type="submit" className="btn btn-primary btn-lg btn-icon justify-content-center" disabled={status === 'sending'}>
            {status === 'sending' ? <span className="spinner-border spinner-border-sm" aria-hidden="true" /> : <Icon name="whatsapp" />}
            {status === 'sending' ? t('form.sending') : t('form.submit')}
          </button>
          <p className="small text-secondary text-center mt-2 mb-0">{t('form.privacy')}</p>
        </div>
      </div>
    </form>
  );
}
