import { useState } from 'react';
import { Icon } from '../../components/Icon';
import { adminApi, useAdminData } from '../api';
import { Card, ErrorBox, fmtDate, Loading, PageHead, useAction } from '../ui';

interface Row {
  id: number;
  fromPath: string;
  toPath: string;
  hits?: number;
  createdAt: string;
}

export default function Redirects() {
  const { data, error, reload } = useAdminData<Row[]>('/redirects');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const { busy, run } = useAction();
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return <Loading />;
  return (
    <>
      <PageHead title="Redirects" sub="Old web addresses that forward to new ones (keeps Google rankings). Added automatically when you change a slug." />
      <Card title="Add redirect" className="mb-4">
        <form
          className="row g-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run(() => adminApi.post('/redirects', { fromPath: from, toPath: to }), 'Redirect added')) {
              setFrom('');
              setTo('');
              reload();
            }
          }}
        >
          <div className="col-md-5">
            <input className="form-control" placeholder="/old-page" aria-label="From path" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="col-md-5">
            <input className="form-control" placeholder="/en/seeds/new-page" aria-label="To path" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="col-md-2 d-grid">
            <button className="btn btn-success" disabled={busy || !from || !to}>
              Add
            </button>
          </div>
        </form>
      </Card>
      <div className="adm-table-wrap">
        <table className="table adm-table align-middle">
          <thead>
            <tr>
              <th>From</th>
              <th>To</th>
              <th className="d-none d-md-table-cell">Added</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.map((r) => (
              <tr key={r.id}>
                <td className="small text-break">{r.fromPath}</td>
                <td className="small text-break">{r.toPath}</td>
                <td className="small d-none d-md-table-cell">{fmtDate(r.createdAt, false)}</td>
                <td className="text-end">
                  <button type="button" className="btn btn-sm btn-light text-danger" aria-label="Delete" onClick={async () => (await run(() => adminApi.del(`/redirects/${r.id}`), 'Deleted')) && reload()}>
                    <Icon name="trash" size={16} />
                  </button>
                </td>
              </tr>
            ))}
            {!data.length && (
              <tr>
                <td colSpan={4} className="text-center text-muted py-4">
                  No redirects.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
