import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { useAdminData } from '../api';
import { Card, en, ErrorBox, fmtDate, Loading, PageHead } from '../ui';
import type { AuditRow, EnquiryRow } from '../types';
import { useAuth } from '../AdminApp';
import { StatusBadge } from './Enquiries';

interface Dash {
  products: number;
  activeProducts: number;
  categories: number;
  newEnquiries: number;
  weekEnquiries: number;
  failedEmails: number;
  recentEnquiries: EnquiryRow[];
  recentActivity: AuditRow[];
}

export default function Dashboard() {
  const { admin } = useAuth();
  const { data, error, loading, reload } = useAdminData<Dash>('/dashboard');
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (loading || !data) return <Loading />;
  const stats = [
    { label: 'New enquiries', value: data.newEnquiries, icon: 'inbox', to: '/admin/enquiries?status=NEW', hot: data.newEnquiries > 0 },
    { label: 'Enquiries this week', value: data.weekEnquiries, icon: 'trending', to: '/admin/enquiries' },
    { label: 'Products shown', value: `${data.activeProducts} / ${data.products}`, icon: 'box', to: '/admin/products' },
    { label: 'Categories', value: data.categories, icon: 'layers', to: '/admin/categories' },
  ];
  return (
    <>
      <PageHead title={`Hello, ${admin.name.split(' ')[0]}`} sub="Here is what is happening on your website.">
        <Link to="/admin/products/new" className="btn btn-success">
          <Icon name="plus" size={16} /> Add product
        </Link>
      </PageHead>
      {data.failedEmails > 0 && (
        <div className="alert alert-warning d-flex gap-2 align-items-center">
          <Icon name="alert" />
          <div>
            {data.failedEmails} enquiry email(s) could not be sent. Check the <Link to="/admin/settings#email">email settings</Link> and send a test email.
          </div>
        </div>
      )}
      <div className="adm-stats">
        {stats.map((s) => (
          <Link key={s.label} to={s.to} className={`adm-stat ${s.hot ? 'hot' : ''}`}>
            <Icon name={s.icon} size={22} />
            <strong>{s.value}</strong>
            <span>{s.label}</span>
          </Link>
        ))}
      </div>
      <div className="row g-4">
        <div className="col-xl-7">
          <Card title="Latest enquiries" actions={<Link to="/admin/enquiries" className="small">View all →</Link>}>
            {data.recentEnquiries.length === 0 ? (
              <p className="text-muted mb-0">No enquiries yet. They appear here when visitors send the enquiry form.</p>
            ) : (
              <div className="list-group list-group-flush">
                {data.recentEnquiries.map((e) => (
                  <Link key={e.id} to={`/admin/enquiries/${e.id}`} className="list-group-item list-group-item-action px-0 d-flex gap-3 align-items-start">
                    <div className="flex-grow-1 min-w-0">
                      <div className="fw-semibold">
                        {e.name} <span className="text-muted fw-normal">· {e.phone}</span>
                      </div>
                      <div className="small text-muted text-truncate">
                        {[e.village, e.district].filter(Boolean).join(', ')}
                        {e.products.length > 0 && ` · ${e.products.map((p) => en(p.product.name)).join(', ')}`}
                      </div>
                    </div>
                    <div className="text-end">
                      <StatusBadge status={e.status} />
                      <div className="small text-muted mt-1">{fmtDate(e.createdAt)}</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>
        <div className="col-xl-5">
          <Card title="Recent activity" actions={<Link to="/admin/audit" className="small">Activity log →</Link>}>
            <ul className="adm-activity">
              {data.recentActivity.map((a) => (
                <li key={a.id}>
                  <strong>{a.admin?.name || 'System'}</strong> {a.action} {a.entity}
                  {a.summary && <span className="text-muted"> – {a.summary}</span>}
                  <div className="small text-muted">{fmtDate(a.createdAt)}</div>
                </li>
              ))}
              {!data.recentActivity.length && <li className="text-muted">Nothing yet.</li>}
            </ul>
          </Card>
          <Card title="Quick links" className="mt-4">
            <div className="d-grid gap-2">
              <Link to="/admin/settings" className="btn btn-light text-start">
                <Icon name="settings" size={16} /> Contact, WhatsApp, email & prices
              </Link>
              <Link to="/admin/content" className="btn btn-light text-start">
                <Icon name="file" size={16} /> Home page and About page text
              </Link>
              <Link to="/admin/categories" className="btn btn-light text-start">
                <Icon name="layers" size={16} /> Add a crop category or a new spec field
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
