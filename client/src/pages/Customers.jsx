import { useState, useEffect } from 'react';
import api from '../api/axios';
import Navbar from '../components/Navbar';
import {
  Users,
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  Phone,
  Mail,
  Building2,
  DollarSign,
  ShoppingBag,
  CheckCircle,
  Tag,
  Star,
  Award,
} from 'lucide-react';

const customerStatuses = ['Active', 'Lead', 'VIP', 'Inactive'];
const customerSources = [
  'Website',
  'Referral',
  'Social Media',
  'Email Campaign',
  'Walk-in',
  'Cold Call',
  'Other',
];

const initialFormState = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  company: '',
  business: '',
  status: 'Lead',
  source: 'Website',
  totalPurchases: '',
  totalSpent: '',
  notes: '',
  tags: '',
  address: {
    city: '',
    state: '',
    country: 'USA',
  },
};

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [businessFilter, setBusinessFilter] = useState('');

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [formData, setFormData] = useState(initialFormState);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    fetchBusinessesList();
  }, []);

  useEffect(() => {
    fetchCustomers();
  }, [page, search, statusFilter, sourceFilter, businessFilter]);

  const fetchBusinessesList = async () => {
    try {
      const res = await api.get('/businesses', { params: { limit: 100 } });
      setBusinesses(res.data.data.businesses || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 10,
        search: search.trim(),
        status: statusFilter,
        source: sourceFilter,
        business: businessFilter,
      };
      const res = await api.get('/customers', { params });
      setCustomers(res.data.data.customers);
      setTotal(res.data.data.total);
      setPages(res.data.data.pages);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch customer records');
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.firstName.trim()) errors.firstName = 'First name is required';
    if (!formData.lastName.trim()) errors.lastName = 'Last name is required';
    if (!formData.email.trim()) {
      errors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = 'Valid email is required';
    }
    if (formData.totalSpent && isNaN(Number(formData.totalSpent))) {
      errors.totalSpent = 'Total spent must be a number';
    }
    if (formData.totalPurchases && isNaN(Number(formData.totalPurchases))) {
      errors.totalPurchases = 'Purchases count must be a number';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleOpenAdd = () => {
    setFormData(initialFormState);
    setFormErrors({});
    setIsEditing(false);
    setCurrentId(null);
    setShowModal(true);
  };

  const handleOpenEdit = (c) => {
    setFormData({
      firstName: c.firstName || '',
      lastName: c.lastName || '',
      email: c.email || '',
      phone: c.phone || '',
      company: c.company || '',
      business: c.business?._id || c.business || '',
      status: c.status || 'Lead',
      source: c.source || 'Website',
      totalPurchases: c.totalPurchases?.toString() || '0',
      totalSpent: c.totalSpent?.toString() || '0',
      notes: c.notes || '',
      tags: c.tags ? c.tags.join(', ') : '',
      address: {
        city: c.address?.city || '',
        state: c.address?.state || '',
        country: c.address?.country || 'USA',
      },
    });
    setFormErrors({});
    setIsEditing(true);
    setCurrentId(c._id);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      const payload = {
        ...formData,
        business: formData.business || undefined,
        totalPurchases: Number(formData.totalPurchases) || 0,
        totalSpent: Number(formData.totalSpent) || 0,
        tags: formData.tags ? formData.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      };

      if (isEditing) {
        await api.put(`/customers/${currentId}`, payload);
        setSuccessMsg('Customer updated successfully!');
      } else {
        await api.post('/customers', payload);
        setSuccessMsg('Customer added successfully!');
      }

      setShowModal(false);
      fetchCustomers();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setFormErrors({ submit: err.response?.data?.message || 'Operation failed' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return;
    try {
      await api.delete(`/customers/${id}`);
      setSuccessMsg('Customer deleted successfully!');
      fetchCustomers();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete customer');
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  return (
    <div className="d-flex flex-column min-vh-100 bg-light">
      <Navbar title="Customer Management" />

      <main className="p-4 flex-grow-1">
        {/* Alerts */}
        {successMsg && (
          <div className="alert alert-success d-flex align-items-center gap-2 shadow-sm" role="alert">
            <CheckCircle size={18} />
            <div>{successMsg}</div>
          </div>
        )}
        {error && (
          <div className="alert alert-danger shadow-sm" role="alert">
            {error}
          </div>
        )}

        {/* Action Header & Filters */}
        <div className="card border-0 shadow-sm p-3 mb-4 rounded-3">
          <div className="row g-3 align-items-center">
            {/* Search */}
            <div className="col-12 col-md-3">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <Search size={16} className="text-muted" />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0"
                  placeholder="Search name, email, company..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
            </div>

            {/* Filter by Status */}
            <div className="col-6 col-md-2">
              <select
                className="form-select"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Statuses</option>
                {customerStatuses.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            {/* Filter by Source */}
            <div className="col-6 col-md-2">
              <select
                className="form-select"
                value={sourceFilter}
                onChange={(e) => {
                  setSourceFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Sources</option>
                {customerSources.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            {/* Filter by Business */}
            <div className="col-6 col-md-3">
              <select
                className="form-select"
                value={businessFilter}
                onChange={(e) => {
                  setBusinessFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Businesses</option>
                {businesses.map((b) => (
                  <option key={b._id} value={b._id}>{b.name}</option>
                ))}
              </select>
            </div>

            {/* Add New Button */}
            <div className="col-6 col-md-2 text-md-end">
              <button onClick={handleOpenAdd} className="btn btn-primary d-inline-flex align-items-center gap-2 w-100 justify-content-center">
                <Plus size={18} />
                <span>New Customer</span>
              </button>
            </div>
          </div>
        </div>

        {/* Customer Table */}
        <div className="card border-0 shadow-sm rounded-3 overflow-hidden">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status" />
            </div>
          ) : customers.length === 0 ? (
            <div className="p-5 text-center">
              <Users size={48} className="text-muted mx-auto mb-3" />
              <h5>No customers found</h5>
              <p className="text-muted small">Try adjusting your filters or add a new customer.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr className="small text-muted text-uppercase">
                    <th className="ps-4">Customer</th>
                    <th>Contact</th>
                    <th>Business</th>
                    <th>Status</th>
                    <th>Source</th>
                    <th>Orders</th>
                    <th className="text-end">Spent</th>
                    <th className="text-end pe-4">Actions</th>
                  </tr>
                </thead>
                <tbody className="small">
                  {customers.map((c) => (
                    <tr key={c._id}>
                      <td className="ps-4">
                        <div className="d-flex align-items-center gap-2">
                          <div className="avatar-circle-sm">
                            {c.firstName.charAt(0)}{c.lastName.charAt(0)}
                          </div>
                          <div>
                            <div className="fw-bold text-dark">{c.firstName} {c.lastName}</div>
                            <small className="text-muted">{c.company || 'Individual'}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div>{c.email}</div>
                        <small className="text-muted">{c.phone || '-'}</small>
                      </td>
                      <td>
                        <span className="badge bg-light text-dark border">
                          {c.business?.name || 'Unassigned'}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${
                          c.status === 'VIP' ? 'bg-warning-subtle text-warning border border-warning-subtle' :
                          c.status === 'Active' ? 'bg-success-subtle text-success' :
                          c.status === 'Lead' ? 'bg-info-subtle text-info' :
                          'bg-secondary-subtle text-secondary'
                        }`}>
                          {c.status}
                        </span>
                      </td>
                      <td>
                        <span className="text-muted">{c.source}</span>
                      </td>
                      <td>
                        <div className="d-flex align-items-center gap-1">
                          <ShoppingBag size={14} className="text-muted" />
                          <span>{c.totalPurchases || 0}</span>
                        </div>
                      </td>
                      <td className="text-end fw-semibold text-dark">
                        {formatCurrency(c.totalSpent)}
                      </td>
                      <td className="text-end pe-4">
                        <div className="d-inline-flex gap-2">
                          <button
                            onClick={() => handleOpenEdit(c)}
                            className="btn btn-sm btn-outline-secondary p-1"
                            title="Edit"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => handleDelete(c._id, `${c.firstName} ${c.lastName}`)}
                            className="btn btn-sm btn-outline-danger p-1"
                            title="Delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {pages > 1 && (
            <div className="d-flex justify-content-between align-items-center px-4 py-3 border-top">
              <span className="small text-muted">
                Showing page {page} of {pages} ({total} total customers)
              </span>
              <div className="d-flex gap-2">
                <button
                  className="btn btn-sm btn-outline-secondary"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </button>
                <button
                  className="btn btn-sm btn-outline-secondary"
                  disabled={page === pages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Create / Edit Modal */}
        {showModal && (
          <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
            <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
              <div className="modal-content border-0 shadow">
                <div className="modal-header">
                  <h5 className="modal-title fw-bold">
                    {isEditing ? 'Edit Customer Details' : 'Add New Customer'}
                  </h5>
                  <button type="button" className="btn-close" onClick={() => setShowModal(false)} />
                </div>
                <form onSubmit={handleSubmit}>
                  <div className="modal-body p-4">
                    {formErrors.submit && (
                      <div className="alert alert-danger py-2 small mb-3">{formErrors.submit}</div>
                    )}

                    <div className="row g-3">
                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">First Name *</label>
                        <input
                          type="text"
                          className={`form-control ${formErrors.firstName ? 'is-invalid' : ''}`}
                          value={formData.firstName}
                          onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                          placeholder="Alice"
                        />
                        {formErrors.firstName && <div className="invalid-feedback">{formErrors.firstName}</div>}
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Last Name *</label>
                        <input
                          type="text"
                          className={`form-control ${formErrors.lastName ? 'is-invalid' : ''}`}
                          value={formData.lastName}
                          onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                          placeholder="Johnson"
                        />
                        {formErrors.lastName && <div className="invalid-feedback">{formErrors.lastName}</div>}
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Email Address *</label>
                        <input
                          type="email"
                          className={`form-control ${formErrors.email ? 'is-invalid' : ''}`}
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="alice@example.com"
                        />
                        {formErrors.email && <div className="invalid-feedback">{formErrors.email}</div>}
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Phone</label>
                        <input
                          type="text"
                          className="form-control"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          placeholder="+1-555-0100"
                        />
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Company Name</label>
                        <input
                          type="text"
                          className="form-control"
                          value={formData.company}
                          onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                          placeholder="Acme Corp"
                        />
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Associated Business</label>
                        <select
                          className="form-select"
                          value={formData.business}
                          onChange={(e) => setFormData({ ...formData, business: e.target.value })}
                        >
                          <option value="">-- Select Business (Optional) --</option>
                          {businesses.map((b) => (
                            <option key={b._id} value={b._id}>{b.name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Customer Status</label>
                        <select
                          className="form-select"
                          value={formData.status}
                          onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                        >
                          {customerStatuses.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Acquisition Source</label>
                        <select
                          className="form-select"
                          value={formData.source}
                          onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                        >
                          {customerSources.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Total Purchases Count</label>
                        <input
                          type="number"
                          className="form-control"
                          value={formData.totalPurchases}
                          onChange={(e) => setFormData({ ...formData, totalPurchases: e.target.value })}
                          placeholder="0"
                        />
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Total Spent ($)</label>
                        <input
                          type="number"
                          className="form-control"
                          value={formData.totalSpent}
                          onChange={(e) => setFormData({ ...formData, totalSpent: e.target.value })}
                          placeholder="0"
                        />
                      </div>

                      <div className="col-12">
                        <label className="form-label small fw-semibold">Internal Notes</label>
                        <textarea
                          rows={2}
                          className="form-control"
                          value={formData.notes}
                          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                          placeholder="Customer preferences, discussion notes..."
                        />
                      </div>

                      <div className="col-12">
                        <label className="form-label small fw-semibold">Tags (comma-separated)</label>
                        <input
                          type="text"
                          className="form-control"
                          value={formData.tags}
                          onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                          placeholder="VIP, Wholesale, Tech"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-light" onClick={() => setShowModal(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                      {submitting ? 'Saving...' : isEditing ? 'Update Customer' : 'Add Customer'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Customers;

