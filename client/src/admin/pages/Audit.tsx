import { useState } from 'react';
import { useAdminData } from '../api';
import { ErrorBox, fmtDate, Loading, PageHead, Pager } from '../ui';
import type { AuditRow, Paged } from '../types';

export default function Audit() {
  const [page, setPage] = useState(1);
  const { data, error, reload } = useAdminData<Paged<AuditRow>>(`/audit?page=${page}`);
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return <Loading />;
  return (
    <>
      <PageHead title="Activity log" sub="Who changed what, and when." />
      <div className="adm-table-wrap">
        <table className="table adm-table align-middle">
          <thead>
            <tr>
              <th>When</th>
              <th>Who</th>
              <th>What</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((a) => (
              <tr key={a.id}>
                <td className="small text-nowrap">{fmtDate(a.createdAt)}</td>
                <td className="small">{a.admin?.name || 'System'}</td>
                <td className="small">
                  <strong>{a.action}</strong> {a.entity}
                  {a.entityId && ` #${a.entityId}`}
                  {a.summary && <span className="text-muted"> – {a.summary}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={Math.ceil(data.total / data.pageSize)} onPage={setPage} />
    </>
  );
}
