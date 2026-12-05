import { useEffect, useState } from 'react';
import Modal from 'react-bootstrap/Modal';
import { LANGS } from '@arka/shared';
import { Icon } from '../../components/Icon';
import { adminApi, useAdminData } from '../api';
import { ErrorBox, Field, fmtDate, LANG_NAMES, Loading, mediaSrc, PageHead, Pager, UploadButton, useAction } from '../ui';
import type { I18n, MediaRow, Paged } from '../types';

export default function MediaLibrary() {
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const { data, error, loading, reload } = useAdminData<Paged<MediaRow>>(`/media?page=${page}&q=${encodeURIComponent(q)}`);
  const [sel, setSel] = useState<MediaRow | null>(null);
  const [alt, setAlt] = useState<I18n>({});
  const { busy, run } = useAction();
  useEffect(() => {
    setAlt(sel?.alt || {});
  }, [sel]);

  const pages = data ? Math.ceil(data.total / data.pageSize) : 1;
  return (
    <>
      <PageHead title="Images" sub={data ? `${data.total} images` : undefined}>
        <UploadButton folder="library" className="btn btn-success" onUploaded={() => (setPage(1), reload())} />
      </PageHead>
      <div className="adm-toolbar">
        <div className="adm-search">
          <Icon name="search" size={16} />
          <input className="form-control" placeholder="Search file name" value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} />
        </div>
      </div>
      <p className="small text-muted">Tip: use clear photos at least 1000 px wide. Images are converted to fast, mobile-friendly sizes automatically.</p>
      {error && <ErrorBox error={error} onRetry={reload} />}
      {loading && !data ? (
        <Loading />
      ) : (
        <div className="adm-media-grid">
          {data?.items.map((m) => (
            <button type="button" key={m.id} className="adm-media-item" onClick={() => setSel(m)} title={m.originalName}>
              <img src={mediaSrc(m, 320)} alt="" loading="lazy" style={{ background: m.color || undefined }} />
              <span className="adm-media-name">{m.originalName}</span>
              {(m._count?.productImages || 0) + (m._count?.categories || 0) === 0 && <span className="adm-media-unused">unused</span>}
            </button>
          ))}
        </div>
      )}
      <Pager page={page} pages={pages} onPage={setPage} />

      <Modal show={!!sel} onHide={() => setSel(null)} size="lg">
        {sel && (
          <>
            <Modal.Header closeButton>
              <Modal.Title className="text-truncate">{sel.originalName}</Modal.Title>
            </Modal.Header>
            <Modal.Body>
              <div className="row g-3">
                <div className="col-md-6">
                  <img src={mediaSrc(sel, 960)} alt="" className="img-fluid rounded" style={{ background: sel.color || undefined }} />
                  <div className="small text-muted mt-2">
                    {sel.width}×{sel.height}px · {(sel.size / 1024).toFixed(0)} KB · {fmtDate(sel.createdAt)}
                    <br />
                    Used by {sel._count?.productImages ?? 0} product(s), {sel._count?.categories ?? 0} categor{sel._count?.categories === 1 ? 'y' : 'ies'}
                  </div>
                </div>
                <div className="col-md-6">
                  <p className="small text-muted">Describe the image for Google and screen readers. If empty, the product name is used.</p>
                  {LANGS.map((l) => (
                    <Field key={l} label={`Alt text – ${LANG_NAMES[l]}`} htmlFor={`alt-${l}`}>
                      <input id={`alt-${l}`} className="form-control" lang={l} value={alt[l] || ''} maxLength={200} onChange={(e) => setAlt({ ...alt, [l]: e.target.value })} />
                    </Field>
                  ))}
                </div>
              </div>
            </Modal.Body>
            <Modal.Footer>
              <button
                type="button"
                className="btn btn-outline-danger me-auto"
                disabled={busy}
                onClick={async () => {
                  const used = (sel._count?.productImages || 0) + (sel._count?.categories || 0);
                  if (!confirm(used ? 'This image is in use. Delete it anyway? It will disappear from those pages.' : 'Delete this image?')) return;
                  if (await run(() => adminApi.del(`/media/${sel.id}${used ? '?force=1' : ''}`), 'Image deleted')) {
                    setSel(null);
                    reload();
                  }
                }}
              >
                <Icon name="trash" size={16} /> Delete
              </button>
              <button type="button" className="btn btn-light" onClick={() => setSel(null)}>
                Close
              </button>
              <button
                type="button"
                className="btn btn-success"
                disabled={busy}
                onClick={async () => {
                  if (await run(() => adminApi.patch(`/media/${sel.id}`, { alt }), 'Saved')) {
                    setSel(null);
                    reload();
                  }
                }}
              >
                Save
              </button>
            </Modal.Footer>
          </>
        )}
      </Modal>
    </>
  );
}
