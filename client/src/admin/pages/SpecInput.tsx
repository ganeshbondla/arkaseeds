import { SEASON_LABELS, SEASONS, type MinMax, type Season, type SpecData, type SpecText } from '@arka/shared';
import { FIELD_TYPE_INFO } from '@arka/shared';
import { useEditLang } from '../ui';
import type { SpecFieldRow, SpecValueRow } from '../types';

type Value = Pick<SpecValueRow, 'data' | 'text'>;

const num = (s: string): number | null => (s.trim() === '' || Number.isNaN(Number(s)) ? null : Number(s));
const str = (n: number | null | undefined) => (n === null || n === undefined ? '' : String(n));
const isMM = (v: unknown): v is MinMax => !!v && typeof v === 'object';

function MinMaxInputs({ id, value, onChange, unit }: { id: string; value: MinMax | null | undefined; onChange: (v: MinMax) => void; unit?: string }) {
  const v = value || {};
  return (
    <div className="input-group adm-minmax">
      <input id={id} className="form-control" inputMode="decimal" placeholder="From" aria-label="From" value={str(v.min)} onChange={(e) => onChange({ ...v, min: num(e.target.value) })} />
      <span className="input-group-text">–</span>
      <input className="form-control" inputMode="decimal" placeholder="To" aria-label="To" value={str(v.max)} onChange={(e) => onChange({ ...v, max: num(e.target.value) })} />
      {unit && <span className="input-group-text">{unit}</span>}
    </div>
  );
}

/** Input for one spec field; the widget depends on the field type. Translatable parts follow the EN/TE/HI tab. */
export function SpecInput({ field, value, onChange }: { field: SpecFieldRow; value: Value | undefined; onChange: (v: Value) => void }) {
  const lang = useEditLang();
  const data: SpecData = value?.data || {};
  const textMap = value?.text || {};
  const text: SpecText = textMap[lang] || {};
  const enText: SpecText = textMap.en || {};
  const unit = field.unit?.[lang] || field.unit?.en || '';
  const id = `spec-${field.id}`;
  const setData = (d: Partial<SpecData>) => onChange({ data: { ...data, ...d }, text: textMap });
  const setText = (t: Partial<SpecText>) => onChange({ data, text: { ...textMap, [lang]: { ...text, ...t } } });
  const ph = (k: keyof SpecText) => (lang !== 'en' && typeof enText[k] === 'string' && enText[k] ? `English: ${enText[k]}` : '');

  const qualifierNote = (
    <div className="row g-2 mt-1">
      <div className="col-sm-5">
        <input className="form-control form-control-sm" lang={lang} placeholder={ph('qualifier') || 'Word before, e.g. Medium / Tall'} aria-label="Word before the value" value={text.qualifier || ''} onChange={(e) => setText({ qualifier: e.target.value })} />
      </div>
      <div className="col-sm-7">
        <input className="form-control form-control-sm" lang={lang} placeholder={ph('note') || 'Note after, optional'} aria-label="Note" value={text.note || ''} onChange={(e) => setText({ note: e.target.value })} />
      </div>
    </div>
  );

  let input: React.ReactNode;
  switch (field.type) {
    case 'TEXT':
      input = <input id={id} className="form-control" lang={lang} placeholder={ph('text')} value={text.text || ''} onChange={(e) => setText({ text: e.target.value })} />;
      break;
    case 'LONGTEXT':
      input = <textarea id={id} className="form-control" rows={3} lang={lang} placeholder={ph('text')} value={text.text || ''} onChange={(e) => setText({ text: e.target.value })} />;
      break;
    case 'LIST': {
      const enItems = (enText.items || []).filter(Boolean);
      input = (
        <textarea
          id={id}
          className="form-control"
          rows={Math.max(3, (text.items?.length || 0) + 1)}
          lang={lang}
          placeholder={lang !== 'en' && enItems.length ? `English:\n${enItems.join('\n')}` : 'One point per line'}
          value={(text.items || []).join('\n')}
          onChange={(e) => setText({ items: e.target.value.split('\n') })}
        />
      );
      break;
    }
    case 'RANGE':
      input = (
        <>
          <MinMaxInputs id={id} value={data} unit={unit} onChange={(v) => setData({ min: v.min, max: v.max })} />
          {qualifierNote}
        </>
      );
      break;
    case 'NUMBER':
      input = (
        <>
          <div className="input-group" style={{ maxWidth: 260 }}>
            <input id={id} className="form-control" inputMode="decimal" value={str(data.value)} onChange={(e) => setData({ value: num(e.target.value) })} />
            {unit && <span className="input-group-text">{unit}</span>}
          </div>
          {qualifierNote}
        </>
      );
      break;
    case 'SEASON_DURATION': {
      const bySeason = SEASONS.some((s) => isMM(data[s]));
      input = (
        <>
          <div className="btn-group btn-group-sm mb-2" role="group" aria-label="Duration mode">
            <button
              type="button"
              className={`btn ${!bySeason ? 'btn-success' : 'btn-outline-success'}`}
              onClick={() => bySeason && onChange({ data: { ...data, all: (isMM(data.kharif) ? data.kharif : null) as MinMax | null, kharif: null, rabi: null, summer: null }, text: textMap })}
            >
              Same for all seasons
            </button>
            <button type="button" className={`btn ${bySeason ? 'btn-success' : 'btn-outline-success'}`} onClick={() => !bySeason && onChange({ data: { ...data, all: null, kharif: data.all || {}, rabi: {} }, text: textMap })}>
              Different per season
            </button>
          </div>
          {!bySeason ? (
            <MinMaxInputs id={id} value={data.all} unit={unit || 'days'} onChange={(v) => setData({ all: v })} />
          ) : (
            <div className="d-grid gap-2">
              {SEASONS.map((s: Season) => (
                <div key={s} className="d-flex align-items-center gap-2">
                  <span className="adm-season-label">{SEASON_LABELS[s].en}</span>
                  <MinMaxInputs id={`${id}-${s}`} value={isMM(data[s]) ? (data[s] as MinMax) : null} unit={unit || 'days'} onChange={(v) => setData({ [s]: v })} />
                </div>
              ))}
              <div className="form-text mt-0">Leave a season empty if the variety is not grown in it.</div>
            </div>
          )}
          {qualifierNote}
        </>
      );
      break;
    }
    case 'SELECT':
      input = (
        <select id={id} className="form-select" value={data.option || ''} onChange={(e) => setData({ option: e.target.value || null })}>
          <option value="">– Not set –</option>
          {field.options.map((o) => (
            <option key={o.key} value={o.key}>
              {o.label[lang] || o.label.en}
            </option>
          ))}
        </select>
      );
      break;
    case 'MULTISELECT': {
      const sel = new Set(data.options || []);
      input = (
        <div className="d-flex flex-wrap gap-3">
          {field.options.map((o) => (
            <div className="form-check" key={o.key}>
              <input
                className="form-check-input"
                type="checkbox"
                id={`${id}-${o.key}`}
                checked={sel.has(o.key)}
                onChange={(e) => {
                  const n = new Set(sel);
                  if (e.target.checked) n.add(o.key);
                  else n.delete(o.key);
                  setData({ options: field.options.map((x) => x.key).filter((k) => n.has(k)) });
                }}
              />
              <label className="form-check-label" htmlFor={`${id}-${o.key}`}>
                {o.label[lang] || o.label.en}
              </label>
            </div>
          ))}
          {!field.options.length && <span className="text-muted small">No options yet – add them in the category's field settings.</span>}
        </div>
      );
      break;
    }
    case 'SEASONS':
      input = (
        <>
          <div className="d-flex flex-wrap gap-3">
            {SEASONS.map((s) => (
              <div className="form-check" key={s}>
                <input className="form-check-input" type="checkbox" id={`${id}-${s}`} checked={data[s] === true} onChange={(e) => setData({ [s]: e.target.checked || null })} />
                <label className="form-check-label" htmlFor={`${id}-${s}`}>
                  {SEASON_LABELS[s][lang]}
                </label>
              </div>
            ))}
          </div>
          <input className="form-control form-control-sm mt-2" lang={lang} placeholder={ph('note') || 'Note, e.g. "Suitable for all soils"'} aria-label="Note" value={text.note || ''} onChange={(e) => setText({ note: e.target.value })} />
        </>
      );
      break;
    case 'URL':
      input = <input id={id} type="url" className="form-control" placeholder="https://…" value={data.url || ''} onChange={(e) => setData({ url: e.target.value || null })} />;
      break;
  }

  const neutral = !FIELD_TYPE_INFO[field.type].translatable && !['RANGE', 'NUMBER', 'SEASON_DURATION', 'SEASONS'].includes(field.type);
  return (
    <div className="adm-spec">
      <label className="form-label" htmlFor={id}>
        {field.label[lang] || field.label.en}
        {field.isRequired && <span className="text-danger"> *</span>}
        {!field.isActive && <span className="badge text-bg-secondary ms-2">hidden field</span>}
        {neutral && lang !== 'en' && <span className="small text-muted ms-2">(same in all languages)</span>}
      </label>
      {input}
      {field.helpText?.en && <div className="form-text">{field.helpText[lang] || field.helpText.en}</div>}
    </div>
  );
}
