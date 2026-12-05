import { Link, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { useAdminData } from '../api';
import { en, ErrorBox, fmtDate, Loading, PageHead, Pager } from '../ui';
import type { EnquiryRow, EnquiryStatus, Paged } from '../types';

export const STATUS_INFO: Record<EnquiryStatus, { label: string; cls: string }> = {
  NEW: { label: 'New', cls: 'text-bg-warning' },
  CONTACTED: { label: 'Contacted', cls: 'text-bg-info' },
  CONVERTED: { label: 'Converted', cls: 'text-bg-success' },
  CLOSED: { label: 'Closed', cls: 'text-bg-secondary' },
  SPAM: { label: 'Spam', cls: 'text-bg-dark' },
};

export function StatusBadge({ status }: { status: EnquiryStatus }) {
  const s = STATUS_INFO[status];
  return <span className={`badge ${s.cls}`}>{s.label}</span>;
}

export default function Enquiries() {
  const [sp, setSp] = useSearchParams();
  const params = new URLSearchParams();
  for (const k of ['status', 'q', 'from', 'to', 'page']) if (sp.get(k)) params.set(k, sp.get(k)!);
  const { data, error, loading, reload } = useAdminData<Paged<EnquiryRow>>(`/enquiries?${params}`);
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v);
    else n.delete(k);
    if (k !== 'page') n.delete('page');
    setSp(n, { replace: true });
  };
  const exportParams = new URLSearchParams(params);
  exportParams.delete('page');

  return (
    <>
      <PageHead title="Enquiries" sub="Messages sent from the website enquiry form.">
        <a className="btn btn-light" href={`/api/v1/admin/enquiries/export.csv?${exportParams}`}>
          <Icon name="download" size={16} /> Export CSV (Excel)
        </a>
      </PageHead>
      <div className="adm-toolbar">
        <div className="adm-search">
          <Icon name="search" size={16} />
          <input className="form-control" placeholder="Name, phone, village…" title="Search by name, phone, village or district" defaultValue={sp.get('q') || ''} onChange={(e) => set('q', e.target.value)} />
        </div>
        <select className="form-select" value={sp.get('status') || ''} onChange={(e) => set('status', e.target.value)} aria-label="Status">
          <option value="">All (except spam)</option>
          {Object.entries(STATUS_INFO).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
        <input type="date" className="form-control" aria-label="From date" value={sp.get('from') || ''} onChange={(e) => set('from', e.target.value)} />
        <input type="date" className="form-control" aria-label="To date" value={sp.get('to') || ''} onChange={(e) => set('to', e.target.value)} />
      </div>
      {error && <ErrorBox error={error} onRetry={reload} />}
      {loading && !data ? (
        <Loading />
      ) : (
        data && (
          <>
            <div className="adm-table-wrap">
              <table className="table adm-table align-middle">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Name & phone</th>
                    <th className="d-none d-md-table-cell">Place</th>
                    <th className="d-none d-lg-table-cell">Products</th>
                    <th>Status</th>
                    <th className="d-none d-sm-table-cell">Email</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((e) => (
                    <tr key={e.id} className={e.status === 'NEW' ? 'fw-semibold' : ''}>
                      <td className="small text-nowrap">{fmtDate(e.createdAt)}</td>
                      <td>
                        <Link to={`/admin/enquiries/${e.id}`} className="text-body">
                          {e.name}
                        </Link>
                        <div className="small text-muted fw-normal">{e.phone}</div>
                      </td>
                      <td className="small d-none d-md-table-cell fw-normal">{[e.village, e.district, e.state].filter(Boolean).join(', ') || '–'}</td>
                      <td className="small d-none d-lg-table-cell fw-normal">{e.products.map((p) => en(p.product.name)).join(', ') || '–'}</td>
                      <td>
                        <StatusBadge status={e.status} />
                      </td>
                      <td className="small d-none d-sm-table-cell fw-normal">
                        {e.emailStatus === 'SENT' ? <span className="text-success">Sent</span> : e.emailStatus === 'FAILED' ? <span className="text-danger">Failed</span> : e.emailStatus === 'SKIPPED' ? <span className="text-muted">Off</span> : <span className="text-muted">Pending</span>}
                      </td>
                    </tr>
                  ))}
                  {!data.items.length && (
                    <tr>
                      <td colSpan={6} className="text-center text-muted py-5">
                        No enquiries found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="d-flex align-items-center justify-content-between">
              <span className="small text-muted">{data.total} total</span>
              <Pager page={data.page} pages={Math.ceil(data.total / data.pageSize)} onPage={(p) => set('page', String(p))} />
            </div>
          </>
        )
      )}
    </>
  );
}
