import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { adminApi, useAdminData } from '../api';
import { en, ErrorBox, Loading, PageHead, StatusPill, Thumb, useAction } from '../ui';
import type { CategoryRow, ProductRow } from '../types';

function packText(p: ProductRow): string {
  return p.packs
    .filter((k) => k.isActive)
    .map((k) => `${Number(k.quantity)} ${k.unit === 'KG' ? 'kg' : 'g'}${k.price != null && k.price !== '' ? ` · ₹${Number(k.price)}` : ''}`)
    .join(', ');
}

export default function Products() {
  const [sp, setSp] = useSearchParams();
  const categoryId = sp.get('category') || '';
  const status = sp.get('status') || '';
  const q = sp.get('q') || '';
  const navigate = useNavigate();
  const cats = useAdminData<CategoryRow[]>('/categories');
  const list = useAdminData<ProductRow[]>('/products');
  const { busy, run } = useAction();
  const [order, setOrder] = useState<number[] | null>(null);

  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v);
    else n.delete(k);
    setSp(n, { replace: true });
  };

  const rows = useMemo(() => {
    let r = list.data || [];
    if (order) r = order.map((id) => r.find((p) => p.id === id)!).filter(Boolean);
    return r.filter((p) => {
      if (categoryId && String(p.categoryId) !== categoryId) return false;
      if (status === 'active' && !p.isActive) return false;
      if (status === 'hidden' && p.isActive) return false;
      if (status === 'featured' && !p.isFeatured) return false;
      if (q && !JSON.stringify([p.name, p.alias, p.slug]).toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
  }, [list.data, order, categoryId, status, q]);

  if (list.error) return <ErrorBox error={list.error} onRetry={list.reload} />;
  if (!list.data) return <Loading />;

  const patch = async (p: ProductRow, d: Partial<Pick<ProductRow, 'isActive' | 'isFeatured'>>) => {
    list.setData((all) => all?.map((x) => (x.id === p.id ? { ...x, ...d } : x)));
    const ok = await run(() => adminApi.patch(`/products/${p.id}`, d));
    if (!ok) list.reload();
  };

  const move = async (p: ProductRow, dir: -1 | 1) => {
    const all = order ? order.map((id) => list.data!.find((x) => x.id === id)!) : list.data!;
    const same = all.filter((x) => x.categoryId === p.categoryId);
    const i = same.findIndex((x) => x.id === p.id);
    const j = i + dir;
    if (j < 0 || j >= same.length) return;
    [same[i], same[j]] = [same[j]!, same[i]!];
    const ids = same.map((x) => x.id);
    let k = 0;
    const next = all.map((x) => (x.categoryId === p.categoryId ? ids[k++]! : x.id));
    setOrder(next);
    await run(() => adminApi.put('/products-order', { ids: next }));
  };

  const filtered = !!(status || q);

  return (
    <>
      <PageHead title="Products" sub={`${list.data.length} seed varieties`}>
        <Link to="/admin/products/new" className="btn btn-success">
          <Icon name="plus" size={16} /> Add product
        </Link>
      </PageHead>
      <div className="adm-toolbar">
        <div className="adm-search">
          <Icon name="search" size={16} />
          <input className="form-control" placeholder="Search name or code" value={q} onChange={(e) => set('q', e.target.value)} />
        </div>
        <select className="form-select" value={categoryId} onChange={(e) => set('category', e.target.value)} aria-label="Category">
          <option value="">All categories</option>
          {cats.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {en(c.name)} ({c._count?.products ?? 0})
            </option>
          ))}
        </select>
        <select className="form-select" value={status} onChange={(e) => set('status', e.target.value)} aria-label="Status">
          <option value="">All</option>
          <option value="active">Visible</option>
          <option value="hidden">Hidden</option>
          <option value="featured">Featured on home</option>
        </select>
      </div>
      <div className="adm-table-wrap">
        <table className="table adm-table align-middle">
          <thead>
            <tr>
              <th style={{ width: 64 }}></th>
              <th>Product</th>
              <th className="d-none d-md-table-cell">Category</th>
              <th className="d-none d-xl-table-cell">Packs / price</th>
              <th className="text-center">Visible</th>
              <th className="text-center d-none d-sm-table-cell">Featured</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className={p.isActive ? '' : 'adm-row-muted'}>
                <td>
                  <Thumb media={p.images[0]?.media} size={48} />
                </td>
                <td>
                  <Link to={`/admin/products/${p.id}`} className="fw-semibold text-body">
                    {en(p.name)}
                  </Link>
                  {en(p.alias) && <span className="text-muted"> ({en(p.alias)})</span>}
                  <div className="small text-muted">
                    /{p.category.slug}/{p.slug}
                    {p.durationMinDays != null && ` · ${p.durationMinDays}–${p.durationMaxDays} days`}
                  </div>
                </td>
                <td className="d-none d-md-table-cell">{en(p.category.name)}</td>
                <td className="d-none d-xl-table-cell small">{packText(p) || <span className="text-muted">–</span>}</td>
                <td className="text-center">
                  <button type="button" className="btn btn-link p-0" onClick={() => patch(p, { isActive: !p.isActive })} title={p.isActive ? 'Hide from website' : 'Show on website'}>
                    <StatusPill on={p.isActive} />
                  </button>
                </td>
                <td className="text-center d-none d-sm-table-cell">
                  <button type="button" className={`btn btn-sm ${p.isFeatured ? 'text-warning' : 'text-muted'}`} onClick={() => patch(p, { isFeatured: !p.isFeatured })} aria-label="Toggle featured" title="Show on the home page">
                    <Icon name="star" size={18} fill={p.isFeatured ? 'currentColor' : 'none'} />
                  </button>
                </td>
                <td className="text-end text-nowrap">
                  {!filtered && (
                    <>
                      <button type="button" className="btn btn-sm btn-light" disabled={busy} onClick={() => move(p, -1)} aria-label="Move up" title="Move up">
                        ↑
                      </button>
                      <button type="button" className="btn btn-sm btn-light ms-1" disabled={busy} onClick={() => move(p, 1)} aria-label="Move down" title="Move down">
                        ↓
                      </button>
                    </>
                  )}
                  <a className="btn btn-sm btn-light ms-1" href={`/en/seeds/${p.category.slug}/${p.slug}`} target="_blank" rel="noopener" title="View on website" aria-label="View">
                    <Icon name="eye" size={16} />
                  </a>
                  <button
                    type="button"
                    className="btn btn-sm btn-light ms-1"
                    title="Duplicate"
                    aria-label="Duplicate"
                    disabled={busy}
                    onClick={async () => {
                      const r = await run(() => adminApi.post<{ id: number }>(`/products/${p.id}/duplicate`), 'Copy created (hidden). Edit it and make it visible.');
                      if (r) navigate(`/admin/products/${r.id}`);
                    }}
                  >
                    <Icon name="copy" size={16} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-light text-danger ms-1"
                    title="Delete"
                    aria-label="Delete"
                    disabled={busy}
                    onClick={async () => {
                      if (!confirm(`Delete "${en(p.name)}" permanently? To remove it from the website only, hide it instead.`)) return;
                      if (await run(() => adminApi.del(`/products/${p.id}`), 'Product deleted')) list.reload();
                    }}
                  >
                    <Icon name="trash" size={16} />
                  </button>
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={7} className="text-center text-muted py-5">
                  No products match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="small text-muted mt-2">Use ↑ ↓ to change the order on the website (within each category). Click Visible/Hidden to show or hide a product.</p>
    </>
  );
}
