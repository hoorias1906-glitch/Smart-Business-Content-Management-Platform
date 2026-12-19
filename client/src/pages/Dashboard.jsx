import { useState, useEffect } from 'react';
import api from '../api/axios';
import Navbar from '../components/Navbar';
import {
  Building2,
  FileText,
  Users,
  DollarSign,
  TrendingUp,
  ArrowUpRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/dashboard/stats');
      setData(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard statistics');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  if (loading) {
    return (
      <div className="d-flex flex-column min-vh-100">
        <Navbar title="Admin Dashboard" />
        <div className="flex-grow-1 d-flex justify-content-center align-items-center">
          <div className="spinner-border text-primary" role="status" />
        </div>
      </div>
    );
  }

  const { stats, recentBusinesses, recentCustomers, charts, topBusinessesByRevenue } = data || {};

  const statCards = [
    {
      title: 'Total Businesses',
      value: stats?.totalBusinesses || 0,
      subtext: `${stats?.activeBusinesses || 0} currently active`,
      icon: Building2,
      color: 'primary',
      bgClass: 'bg-primary-subtle',
      link: '/businesses',
    },
    {
      title: 'Content Items',
      value: stats?.totalContent || 0,
      subtext: `${stats?.publishedContent || 0} published articles`,
      icon: FileText,
      color: 'success',
      bgClass: 'bg-success-subtle',
      link: '/content',
    },
    {
      title: 'Total Customers',
      value: stats?.totalCustomers || 0,
      subtext: `${stats?.activeCustomers || 0} active clients`,
      icon: Users,
      color: 'info',
      bgClass: 'bg-info-subtle',
      link: '/customers',
    },
    {
      title: 'Total Revenue',
      value: formatCurrency(stats?.totalRevenue),
      subtext: 'Across all managed businesses',
      icon: DollarSign,
      color: 'warning',
      bgClass: 'bg-warning-subtle',
      link: '/businesses',
    },
  ];

  return (
    <div className="d-flex flex-column min-vh-100 bg-light">
      <Navbar title="Admin Dashboard" />

      <main className="p-4 flex-grow-1">
        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        {/* Welcome Banner */}
        <div className="card border-0 shadow-sm mb-4 bg-gradient-primary text-white p-4 rounded-4">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
            <div>
              <h4 className="fw-bold mb-1">Smart Business & Content Management Platform</h4>
              <p className="mb-0 text-white-50 small">
                Real-time operational metrics fetched directly from MongoDB database.
              </p>
            </div>
            <div className="d-flex gap-2">
              <Link to="/businesses" className="btn btn-light btn-sm fw-semibold">
                Manage Businesses
              </Link>
              <Link to="/content" className="btn btn-outline-light btn-sm fw-semibold">
                New Content
              </Link>
            </div>
          </div>
        </div>

        {/* 4 Stat Cards */}
        <div className="row g-3 mb-4">
          {statCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <div key={idx} className="col-12 col-sm-6 col-xl-3">
                <div className="card stat-card border-0 shadow-sm h-100 rounded-3">
                  <div className="card-body p-3 d-flex align-items-center gap-3">
                    <div className={`stat-icon-wrapper rounded-3 ${card.bgClass} text-${card.color} p-3`}>
                      <Icon size={24} />
                    </div>
                    <div className="flex-grow-1">
                      <div className="text-muted small fw-medium">{card.title}</div>
                      <h4 className="fw-bold mb-0 text-dark">{card.value}</h4>
                      <small className="text-muted" style={{ fontSize: '0.74rem' }}>{card.subtext}</small>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Charts & Breakdown Section */}
        <div className="row g-4 mb-4">
          {/* Content Status Distribution */}
          <div className="col-12 col-lg-4">
            <div className="card border-0 shadow-sm h-100 rounded-3">
              <div className="card-header bg-white border-0 pt-3 px-3 d-flex justify-content-between align-items-center">
                <h6 className="fw-bold mb-0">Content Status</h6>
                <FileText size={16} className="text-muted" />
              </div>
              <div className="card-body p-3">
                {charts?.contentByStatus?.length ? (
                  charts.contentByStatus.map((c, idx) => {
                    const badgeColor =
                      c._id === 'Published' ? 'bg-success' :
                      c._id === 'Draft' ? 'bg-warning text-dark' :
                      c._id === 'Scheduled' ? 'bg-info' : 'bg-secondary';
                    const pct = Math.round((c.count / (stats?.totalContent || 1)) * 100);
                    return (
                      <div key={idx} className="mb-3">
                        <div className="d-flex justify-content-between align-items-center mb-1 small">
                          <span className="fw-semibold">{c._id}</span>
                          <span className="text-muted">{c.count} items ({pct}%)</span>
                        </div>
                        <div className="progress" style={{ height: '7px' }}>
                          <div
                            className={`progress-bar ${badgeColor}`}
                            role="progressbar"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-muted small">No content records found</p>
                )}
              </div>
            </div>
          </div>

          {/* Business by Industry Type */}
          <div className="col-12 col-lg-4">
            <div className="card border-0 shadow-sm h-100 rounded-3">
              <div className="card-header bg-white border-0 pt-3 px-3 d-flex justify-content-between align-items-center">
                <h6 className="fw-bold mb-0">Businesses by Industry</h6>
                <Building2 size={16} className="text-muted" />
              </div>
              <div className="card-body p-3">
                {charts?.businessByType?.length ? (
                  charts.businessByType.slice(0, 5).map((b, idx) => {
                    const pct = Math.round((b.count / (stats?.totalBusinesses || 1)) * 100);
                    return (
                      <div key={idx} className="mb-3">
                        <div className="d-flex justify-content-between align-items-center mb-1 small">
                          <span className="fw-semibold">{b._id}</span>
                          <span className="text-muted">{b.count} ({pct}%)</span>
                        </div>
                        <div className="progress" style={{ height: '7px' }}>
                          <div
                            className="progress-bar bg-primary"
                            role="progressbar"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-muted small">No business records found</p>
                )}
              </div>
            </div>
          </div>

          {/* Top Businesses by Revenue */}
          <div className="col-12 col-lg-4">
            <div className="card border-0 shadow-sm h-100 rounded-3">
              <div className="card-header bg-white border-0 pt-3 px-3 d-flex justify-content-between align-items-center">
                <h6 className="fw-bold mb-0">Top Performing Businesses</h6>
                <TrendingUp size={16} className="text-success" />
              </div>
              <div className="card-body p-3">
                {topBusinessesByRevenue?.length ? (
                  <div className="list-group list-group-flush">
                    {topBusinessesByRevenue.map((biz, idx) => (
                      <div key={biz._id} className="list-group-item px-0 py-2 d-flex justify-content-between align-items-center border-0">
                        <div className="d-flex align-items-center gap-2">
                          <span className="badge bg-light text-dark fw-bold">{idx + 1}</span>
                          <div>
                            <div className="fw-semibold small">{biz.name}</div>
                            <small className="text-muted">{biz.type}</small>
                          </div>
                        </div>
                        <span className="fw-bold text-success small">
                          {formatCurrency(biz.revenue)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted small">No revenue data</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity Tables */}
        <div className="row g-4">
          {/* Recent Businesses */}
          <div className="col-12 col-lg-6">
            <div className="card border-0 shadow-sm rounded-3">
              <div className="card-header bg-white border-0 pt-3 px-3 d-flex justify-content-between align-items-center">
                <h6 className="fw-bold mb-0">Recent Businesses</h6>
                <Link to="/businesses" className="text-decoration-none small text-primary d-flex align-items-center gap-1">
                  View All <ArrowUpRight size={14} />
                </Link>
              </div>
              <div className="table-responsive p-3">
                <table className="table table-hover align-middle mb-0 small">
                  <thead className="table-light">
                    <tr>
                      <th>Business</th>
                      <th>Type</th>
                      <th>Status</th>
                      <th className="text-end">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentBusinesses?.map((biz) => (
                      <tr key={biz._id}>
                        <td className="fw-semibold">{biz.name}</td>
                        <td><span className="badge bg-light text-dark">{biz.type}</span></td>
                        <td>
                          <span className={`badge ${
                            biz.status === 'Active' ? 'bg-success-subtle text-success' :
                            biz.status === 'Inactive' ? 'bg-danger-subtle text-danger' :
                            'bg-warning-subtle text-warning'
                          }`}>
                            {biz.status}
                          </span>
                        </td>
                        <td className="text-end fw-semibold">{formatCurrency(biz.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Recent Customers */}
          <div className="col-12 col-lg-6">
            <div className="card border-0 shadow-sm rounded-3">
              <div className="card-header bg-white border-0 pt-3 px-3 d-flex justify-content-between align-items-center">
                <h6 className="fw-bold mb-0">Recent Customers</h6>
                <Link to="/customers" className="text-decoration-none small text-primary d-flex align-items-center gap-1">
                  View All <ArrowUpRight size={14} />
                </Link>
              </div>
              <div className="table-responsive p-3">
                <table className="table table-hover align-middle mb-0 small">
                  <thead className="table-light">
                    <tr>
                      <th>Customer</th>
                      <th>Email</th>
                      <th>Status</th>
                      <th>Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentCustomers?.map((c) => (
                      <tr key={c._id}>
                        <td className="fw-semibold">{c.firstName} {c.lastName}</td>
                        <td className="text-muted">{c.email}</td>
                        <td>
                          <span className={`badge ${
                            c.status === 'VIP' ? 'bg-warning-subtle text-warning' :
                            c.status === 'Active' ? 'bg-success-subtle text-success' :
                            c.status === 'Lead' ? 'bg-info-subtle text-info' :
                            'bg-secondary-subtle text-secondary'
                          }`}>
                            {c.status}
                          </span>
                        </td>
                        <td className="text-muted">
                          {new Date(c.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;

