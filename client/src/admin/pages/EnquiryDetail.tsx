import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { normalisePhone } from '@arka/shared';
import { Icon } from '../../components/Icon';
import { adminApi, useAdminData } from '../api';
import { useAuth } from '../AdminApp';
import { Card, en, ErrorBox, fmtDate, Loading, PageHead, useAction } from '../ui';
import type { EnquiryRow, EnquiryStatus } from '../types';
import { STATUS_INFO } from './Enquiries';

export default function EnquiryDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { admin } = useAuth();
  const { data, setData, error, reload } = useAdminData<EnquiryRow>(`/enquiries/${id}`);
  const [notes, setNotes] = useState('');
  const { busy, run } = useAction();
  useEffect(() => {
    setNotes(data?.adminNotes || '');
  }, [data?.adminNotes]);
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const update = async (d: { status?: EnquiryStatus; adminNotes?: string }, msg: string) => {
    const r = await run(() => adminApi.patch<EnquiryRow>(`/enquiries/${id}`, d), msg);
    if (r) setData({ ...data, ...r, products: data.products });
  };
  const digits = normalisePhone(data.phone);
  const waPhone = digits.length === 10 ? `91${digits}` : digits;
  const greeting = data.lang === 'te' ? 'నమస్కారం' : data.lang === 'hi' ? 'नमस्ते' : 'Hello';
  const wa = `https://wa.me/${waPhone}?text=${encodeURIComponent(`${greeting} ${data.name}, thank you for your enquiry to Arka Seeds.`)}`;

  const rows: [string, React.ReactNode][] = [
    ['Phone', <a href={`tel:${data.phone}`}>{data.phone}</a>],
    ['Email', data.email ? <a href={`mailto:${data.email}`}>{data.email}</a> : '–'],
    ['Village / Mandal', data.village || '–'],
    ['District', data.district || '–'],
    ['State', data.state || '–'],
    [
      'Products',
      data.products.length
        ? data.products.map((p, i) => (
            <span key={p.product.id}>
              {i > 0 && ', '}
              <Link to={`/admin/products/${p.product.id}`}>{en(p.product.name)}</Link>
            </span>
          ))
        : '–',
    ],
    ['Quantity', data.quantity || '–'],
    ['Language', { en: 'English', te: 'Telugu', hi: 'Hindi' }[data.lang] || data.lang],
    ['Sent from', data.sourceUrl ? <a href={data.sourceUrl} target="_blank" rel="noopener">{data.sourceUrl.replace(/^https?:\/\/[^/]+/, '')}</a> : '–'],
    ['Received', fmtDate(data.createdAt)],
  ];

  return (
    <>
      <PageHead title={data.name} sub={<Link to="/admin/enquiries">← All enquiries</Link>}>
        <a className="btn btn-success" href={wa} target="_blank" rel="noopener">
          <Icon name="whatsapp" size={16} /> Reply on WhatsApp
        </a>
        <a className="btn btn-light" href={`tel:${data.phone}`}>
          <Icon name="phone" size={16} /> Call
        </a>
      </PageHead>
      <div className="row g-4">
        <div className="col-lg-7">
          <Card title="Details">
            <dl className="adm-dl">
              {rows.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            {data.message && (
              <>
                <h3 className="adm-subhead">Message</h3>
                <p style={{ whiteSpace: 'pre-wrap' }}>{data.message}</p>
              </>
            )}
          </Card>
        </div>
        <div className="col-lg-5">
          <Card title="Status">
            <div className="d-flex flex-wrap gap-2 mb-3">
              {(Object.keys(STATUS_INFO) as EnquiryStatus[]).map((s) => (
                <button key={s} type="button" disabled={busy} className={`btn btn-sm ${data.status === s ? 'btn-success' : 'btn-outline-secondary'}`} onClick={() => update({ status: s }, `Marked as ${STATUS_INFO[s].label}`)}>
                  {STATUS_INFO[s].label}
                </button>
              ))}
            </div>
            <label className="form-label" htmlFor="notes">
              Internal notes
            </label>
            <textarea id="notes" className="form-control mb-2" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Called on Monday, will order 20 bags" />
            <button type="button" className="btn btn-sm btn-success" disabled={busy || notes === (data.adminNotes || '')} onClick={() => update({ adminNotes: notes }, 'Notes saved')}>
              Save notes
            </button>
          </Card>
          <Card title="Email notification" className="mt-4">
            <p className="mb-2">
              Status:{' '}
              <strong className={data.emailStatus === 'FAILED' ? 'text-danger' : data.emailStatus === 'SENT' ? 'text-success' : ''}>{data.emailStatus.toLowerCase()}</strong>
              {data.emailAttempts > 0 && <span className="text-muted"> · {data.emailAttempts} attempt(s)</span>}
            </p>
            {data.emailError && <p className="small text-danger">{data.emailError}</p>}
            <button
              type="button"
              className="btn btn-sm btn-outline-success"
              disabled={busy}
              onClick={async () => {
                const r = await run(() => adminApi.post<EnquiryRow>(`/enquiries/${id}/resend-email`), 'Email sent again');
                if (r) setData({ ...data, ...r, products: data.products });
              }}
            >
              <Icon name="send" size={14} /> Send email again
            </button>
          </Card>
          {admin.role === 'SUPER_ADMIN' && (
            <button
              type="button"
              className="btn btn-link text-danger mt-3 px-0"
              onClick={async () => {
                if (confirm('Delete this enquiry permanently?') && (await run(() => adminApi.del(`/enquiries/${id}`), 'Enquiry deleted'))) navigate('/admin/enquiries');
              }}
            >
              Delete enquiry
            </button>
          )}
        </div>
      </div>
    </>
  );
}
