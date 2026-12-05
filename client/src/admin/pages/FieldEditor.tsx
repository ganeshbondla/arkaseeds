import { useEffect, useState } from 'react';
import Modal from 'react-bootstrap/Modal';
import { FIELD_TYPE_INFO, FIELD_TYPES, slugify, type FieldType, type Lang } from '@arka/shared';
import { Icon } from '../../components/Icon';
import { adminApi } from '../api';
import { EditLangProvider, en, Field, I18nInput, LangTabs, Switch, useAction } from '../ui';
import type { FieldOption, I18n, SpecFieldRow } from '../types';

type Draft = Omit<SpecFieldRow, 'id' | 'categoryId' | '_count'>;

const NEW: Draft = {
  key: '',
  type: 'TEXT',
  label: {},
  unit: {},
  helpText: {},
  sortOrder: 999,
  isRequired: false,
  showOnCard: false,
  isFilterable: false,
  isComparable: true,
  isActive: true,
  options: [],
};

const keyify = (s: string) => slugify(s).replace(/-/g, '_').replace(/^[^a-z]+/, '');
const cleanI18n = (v: I18n | null) => {
  const o: I18n = {};
  for (const [k, s] of Object.entries(v || {})) if (s?.trim()) o[k as Lang] = s.trim();
  return Object.keys(o).length ? o : null;
};

/** Modal to add or edit one specification field of a category template. */
export function FieldEditor({ field, categoryId, onClose, onSaved }: { field: SpecFieldRow | 'new' | null; categoryId: number | null; onClose: () => void; onSaved: () => void }) {
  const [d, setD] = useState<Draft>(NEW);
  const [lang, setLang] = useState<Lang>('en');
  const [keyTouched, setKeyTouched] = useState(false);
  const { busy, run } = useAction();
  const isNew = field === 'new';
  const used = field && field !== 'new' ? field._count?.values ?? 0 : 0;

  useEffect(() => {
    if (!field) return;
    setLang('en');
    if (field === 'new') {
      setD(NEW);
      setKeyTouched(false);
    } else {
      setD({ ...field, unit: field.unit || {}, helpText: field.helpText || {}, options: field.options.map((o) => ({ ...o })) });
      setKeyTouched(true);
    }
  }, [field]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const hasOptions = d.type === 'SELECT' || d.type === 'MULTISELECT';
  const canFilter = ['SELECT', 'MULTISELECT', 'SEASONS', 'SEASON_DURATION'].includes(d.type);

  const save = async () => {
    const body = {
      ...d,
      categoryId,
      label: { en: '', ...cleanI18n(d.label) },
      unit: cleanI18n(d.unit),
      helpText: cleanI18n(d.helpText),
      isFilterable: canFilter && d.isFilterable,
      options: hasOptions ? d.options.filter((o) => o.key && o.label.en).map((o, i) => ({ ...o, label: { en: '', ...cleanI18n(o.label) }, sortOrder: i })) : [],
    };
    const ok = await run(() => (isNew ? adminApi.post('/fields', body) : adminApi.put(`/fields/${(field as SpecFieldRow).id}`, body)), 'Field saved');
    if (ok) {
      onSaved();
      onClose();
    }
  };

  const setOpt = (i: number, o: Partial<FieldOption>) => set('options', d.options.map((x, k) => (k === i ? { ...x, ...o } : x)));

  return (
    <Modal show={!!field} onHide={onClose} size="lg" scrollable backdrop="static">
      <EditLangProvider value={lang}>
        <Modal.Header closeButton>
          <Modal.Title>{isNew ? 'Add field' : `Edit field: ${en(d.label)}`}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="mb-3">
            <LangTabs value={lang} onChange={setLang} />
          </div>
          <div className="row">
            <div className="col-md-6">
              <I18nInput
                id="f-label"
                label="Label"
                value={d.label}
                required
                maxLength={120}
                placeholder="e.g. Plant Height"
                onChange={(v) => setD((x) => ({ ...x, label: v, key: keyTouched ? x.key : keyify(v.en || '') }))}
              />
            </div>
            <div className="col-md-6">
              <Field label="Type" htmlFor="f-type" help={used ? `Cannot change: ${used} product(s) already have a value.` : FIELD_TYPE_INFO[d.type].help}>
                <select id="f-type" className="form-select" value={d.type} disabled={used > 0} onChange={(e) => set('type', e.target.value as FieldType)}>
                  {FIELD_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {FIELD_TYPE_INFO[t].label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="col-md-6">
              <Field label="Key (internal name)" htmlFor="f-key" help="Lowercase, e.g. plant_height. Used in filter links.">
                <input
                  id="f-key"
                  className="form-control"
                  value={d.key}
                  onChange={(e) => {
                    setKeyTouched(true);
                    set('key', e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'));
                  }}
                />
              </Field>
            </div>
            {['RANGE', 'NUMBER', 'SEASON_DURATION'].includes(d.type) && (
              <div className="col-md-6">
                <I18nInput id="f-unit" label="Unit" value={d.unit} onChange={(v) => set('unit', v)} maxLength={60} placeholder={d.type === 'SEASON_DURATION' ? 'days' : 'e.g. cm'} />
              </div>
            )}
          </div>
          <I18nInput id="f-help" label="Help text for admins" value={d.helpText} onChange={(v) => set('helpText', v)} maxLength={300} />

          {hasOptions && (
            <Field label="Options">
              {d.options.map((o, i) => (
                <div key={o.id ?? `n${i}`} className="d-flex gap-2 mb-2">
                  <input
                    className="form-control"
                    style={{ maxWidth: 170 }}
                    placeholder="key"
                    aria-label="Option key"
                    value={o.key}
                    onChange={(e) => setOpt(i, { key: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_') })}
                  />
                  <input
                    className="form-control"
                    lang={lang}
                    placeholder={lang !== 'en' && o.label.en ? `English: ${o.label.en}` : 'Label'}
                    aria-label={`Option label (${lang})`}
                    value={o.label[lang] || ''}
                    onChange={(e) => setOpt(i, { label: { ...o.label, [lang]: e.target.value }, key: o.key || (lang === 'en' ? keyify(e.target.value) : o.key) })}
                  />
                  <button type="button" className="btn btn-light" disabled={i === 0} onClick={() => { const a = [...d.options]; [a[i - 1], a[i]] = [a[i]!, a[i - 1]!]; set('options', a); }} aria-label="Move up">↑</button>
                  <button type="button" className="btn btn-light text-danger" onClick={() => set('options', d.options.filter((_, k) => k !== i))} aria-label="Remove option">
                    <Icon name="x" size={16} />
                  </button>
                </div>
              ))}
              <button type="button" className="btn btn-sm btn-outline-success" onClick={() => set('options', [...d.options, { key: '', label: {} }])}>
                <Icon name="plus" size={14} /> Add option
              </button>
            </Field>
          )}

          <div className="row mt-2">
            <div className="col-md-6">
              <Switch id="f-active" label="Show this field" checked={d.isActive} onChange={(v) => set('isActive', v)} help="Turn off to hide it everywhere without losing values." />
              <Switch id="f-req" label="Required" checked={d.isRequired} onChange={(v) => set('isRequired', v)} />
              <Switch id="f-card" label="Show on product cards" checked={d.showOnCard} onChange={(v) => set('showOnCard', v)} help="Keep to 1–2 fields per category." />
            </div>
            <div className="col-md-6">
              <Switch id="f-cmp" label="Show in comparison table" checked={d.isComparable} onChange={(v) => set('isComparable', v)} />
              {canFilter && <Switch id="f-filter" label="Use as a filter on the seeds page" checked={d.isFilterable} onChange={(v) => set('isFilterable', v)} />}
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <button type="button" className="btn btn-light" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-success" disabled={busy || !d.label.en || !d.key} onClick={save}>
            Save field
          </button>
        </Modal.Footer>
      </EditLangProvider>
    </Modal>
  );
}
