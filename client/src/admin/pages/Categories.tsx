import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { adminApi, useAdminData } from '../api';
import { en, ErrorBox, Loading, PageHead, StatusPill, Thumb, useAction } from '../ui';
import type { CategoryRow } from '../types';

export default function Categories() {
  const { data, setData, error, reload } = useAdminData<CategoryRow[]>('/categories');
  const { busy, run } = useAction();
  const [, force] = useState(0);
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const move = async (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= data.length) return;
    const next = [...data];
    [next[i], next[j]] = [next[j]!, next[i]!];
    setData(next);
    force((x) => x + 1);
    await run(() => adminApi.put('/categories-order', { ids: next.map((c) => c.id) }));
  };

  return (
    <>
      <PageHead title="Categories & fields" sub="Each crop category has its own list of specification fields (its template).">
        <Link to="/admin/categories/global" className="btn btn-light">
          <Icon name="layers" size={16} /> Fields for all categories
        </Link>
        <Link to="/admin/categories/new" className="btn btn-success">
          <Icon name="plus" size={16} /> Add category
        </Link>
      </PageHead>
      <div className="adm-table-wrap">
        <table className="table adm-table align-middle">
          <thead>
            <tr>
              <th style={{ width: 64 }}></th>
              <th>Category</th>
              <th className="text-center">Products</th>
              <th className="text-center d-none d-sm-table-cell">Fields</th>
              <th className="text-center">Status</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {data.map((c, i) => (
              <tr key={c.id} className={c.isActive ? '' : 'adm-row-muted'}>
                <td>
                  <Thumb media={c.image} size={48} />
                </td>
                <td>
                  <Link to={`/admin/categories/${c.id}`} className="fw-semibold text-body">
                    {en(c.name)}
                  </Link>
                  <div className="small text-muted">/seeds/{c.slug}</div>
                </td>
                <td className="text-center">
                  <Link to={`/admin/products?category=${c.id}`}>{c._count?.products ?? 0}</Link>
                </td>
                <td className="text-center d-none d-sm-table-cell">{c._count?.fields ?? 0}</td>
                <td className="text-center">
                  <StatusPill on={c.isActive} />
                </td>
                <td className="text-end text-nowrap">
                  <button type="button" className="btn btn-sm btn-light" disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label="Move up">
                    ↑
                  </button>
                  <button type="button" className="btn btn-sm btn-light ms-1" disabled={busy || i === data.length - 1} onClick={() => move(i, 1)} aria-label="Move down">
                    ↓
                  </button>
                  <Link to={`/admin/categories/${c.id}`} className="btn btn-sm btn-light ms-1" aria-label="Edit">
                    <Icon name="edit" size={16} />
                  </Link>
                  <button
                    type="button"
                    className="btn btn-sm btn-light text-danger ms-1"
                    aria-label="Delete"
                    disabled={busy}
                    onClick={async () => {
                      if (!confirm(`Delete category "${en(c.name)}" and its field template?`)) return;
                      if (await run(() => adminApi.del(`/categories/${c.id}`), 'Category deleted')) reload();
                    }}
                  >
                    <Icon name="trash" size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
