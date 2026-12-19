import { useState, useEffect } from 'react';
import api from '../api/axios';
import Navbar from '../components/Navbar';
import {
  Building2,
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  ExternalLink,
  Phone,
  Mail,
  MapPin,
  DollarSign,
  Users,
  X,
  CheckCircle,
} from 'lucide-react';

const businessTypes = [
  'Retail',
  'Technology',
  'Healthcare',
  'Finance',
  'Education',
  'Manufacturing',
  'Food & Beverage',
  'Real Estate',
  'Consulting',
  'Other',
];

const initialFormState = {
  name: '',
  type: 'Technology',
  email: '',
  phone: '',
  website: '',
  description: '',
  status: 'Active',
  revenue: '',
  employees: '',
  address: {
    street: '',
    city: '',
    state: '',
    country: 'USA',
    zip: '',
  },
  tags: '',
};

const Businesses = () => {
  const [businesses, setBusinesses] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Search & Filter
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [formData, setFormData] = useState(initialFormState);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    fetchBusinesses();
  }, [page, search, statusFilter, typeFilter]);

  const fetchBusinesses = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 9,
        search: search.trim(),
        status: statusFilter,
        type: typeFilter,
      };
      const res = await api.get('/businesses', { params });
      setBusinesses(res.data.data.businesses);
      setTotal(res.data.data.total);
      setPages(res.data.data.pages);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch businesses');
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.name.trim()) errors.name = 'Business name is required';
    if (!formData.email.trim()) {
      errors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = 'Valid email is required';
    }
    if (!formData.phone.trim()) errors.phone = 'Phone number is required';
    if (formData.revenue && isNaN(Number(formData.revenue))) {
      errors.revenue = 'Revenue must be a number';
    }
    if (formData.employees && isNaN(Number(formData.employees))) {
      errors.employees = 'Employees must be a number';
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

  const handleOpenEdit = (biz) => {
    setFormData({
      name: biz.name || '',
      type: biz.type || 'Technology',
      email: biz.email || '',
      phone: biz.phone || '',
      website: biz.website || '',
      description: biz.description || '',
      status: biz.status || 'Active',
      revenue: biz.revenue?.toString() || '',
      employees: biz.employees?.toString() || '',
      address: {
        street: biz.address?.street || '',
        city: biz.address?.city || '',
        state: biz.address?.state || '',
        country: biz.address?.country || 'USA',
        zip: biz.address?.zip || '',
      },
      tags: biz.tags ? biz.tags.join(', ') : '',
    });
    setFormErrors({});
    setIsEditing(true);
    setCurrentId(biz._id);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      const payload = {
        ...formData,
        revenue: Number(formData.revenue) || 0,
        employees: Number(formData.employees) || 0,
        tags: formData.tags ? formData.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      };

      if (isEditing) {
        await api.put(`/businesses/${currentId}`, payload);
        setSuccessMsg('Business updated successfully!');
      } else {
        await api.post('/businesses', payload);
        setSuccessMsg('Business created successfully!');
      }

      setShowModal(false);
      fetchBusinesses();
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
      await api.delete(`/businesses/${id}`);
      setSuccessMsg('Business deleted successfully!');
      fetchBusinesses();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete business');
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
      <Navbar title="Business Management" />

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

        {/* Action Header */}
        <div className="card border-0 shadow-sm p-3 mb-4 rounded-3">
          <div className="row g-3 align-items-center">
            {/* Search Input */}
            <div className="col-12 col-md-4">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0">
                  <Search size={16} className="text-muted" />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0"
                  placeholder="Search by name, email, type..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
            </div>

            {/* Filter by Type */}
            <div className="col-6 col-md-3">
              <select
                className="form-select"
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Industries</option>
                {businessTypes.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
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
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Pending">Pending</option>
              </select>
            </div>

            {/* Add New Button */}
            <div className="col-12 col-md-3 text-md-end">
              <button onClick={handleOpenAdd} className="btn btn-primary d-inline-flex align-items-center gap-2">
                <Plus size={18} />
                <span>Add Business</span>
              </button>
            </div>
          </div>
        </div>

        {/* Business Cards Grid */}
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status" />
          </div>
        ) : businesses.length === 0 ? (
          <div className="card border-0 shadow-sm p-5 text-center rounded-3">
            <Building2 size={48} className="text-muted mx-auto mb-3" />
            <h5>No businesses found</h5>
            <p className="text-muted small">Try adjusting your search criteria or add a new business.</p>
          </div>
        ) : (
          <div className="row g-3">
            {businesses.map((biz) => (
              <div key={biz._id} className="col-12 col-md-6 col-xl-4">
                <div className="card border-0 shadow-sm h-100 rounded-3 hover-card">
                  <div className="card-body p-4 d-flex flex-column">
                    {/* Header */}
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <div>
                        <h6 className="fw-bold mb-1 text-dark">{biz.name}</h6>
                        <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                          {biz.type}
                        </span>
                      </div>
                      <span className={`badge ${
                        biz.status === 'Active' ? 'bg-success-subtle text-success' :
                        biz.status === 'Inactive' ? 'bg-danger-subtle text-danger' :
                        'bg-warning-subtle text-warning'
                      }`}>
                        {biz.status}
                      </span>
                    </div>

                    <p className="text-muted small mb-3 flex-grow-1" style={{ minHeight: '38px' }}>
                      {biz.description || 'No description provided.'}
                    </p>

                    {/* Meta Info */}
                    <div className="d-flex flex-column gap-1 small text-muted mb-3 border-top pt-2">
                      <div className="d-flex align-items-center gap-2">
                        <Mail size={14} className="text-primary" />
                        <span className="text-truncate">{biz.email}</span>
                      </div>
                      <div className="d-flex align-items-center gap-2">
                        <Phone size={14} className="text-primary" />
                        <span>{biz.phone}</span>
                      </div>
                      {biz.address?.city && (
                        <div className="d-flex align-items-center gap-2">
                          <MapPin size={14} className="text-primary" />
                          <span>{biz.address.city}, {biz.address.state}</span>
                        </div>
                      )}
                    </div>

                    {/* Stats */}
                    <div className="row g-2 text-center bg-light rounded-2 p-2 mb-3 small">
                      <div className="col-6">
                        <div className="text-muted" style={{ fontSize: '0.72rem' }}>Revenue</div>
                        <div className="fw-bold text-success">{formatCurrency(biz.revenue)}</div>
                      </div>
                      <div className="col-6">
                        <div className="text-muted" style={{ fontSize: '0.72rem' }}>Employees</div>
                        <div className="fw-bold text-dark">{biz.employees}</div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="d-flex justify-content-between align-items-center pt-2 border-top">
                      {biz.website ? (
                        <a
                          href={biz.website.startsWith('http') ? biz.website : `https://${biz.website}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-sm btn-link text-decoration-none p-0 d-flex align-items-center gap-1 small"
                        >
                          <span>Website</span>
                          <ExternalLink size={12} />
                        </a>
                      ) : <span />}
                      <div className="d-flex gap-2">
                        <button
                          onClick={() => handleOpenEdit(biz)}
                          className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1"
                        >
                          <Edit size={14} />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(biz._id, biz.name)}
                          className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1"
                        >
                          <Trash2 size={14} />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {pages > 1 && (
          <div className="d-flex justify-content-center align-items-center gap-2 mt-4">
            <button
              className="btn btn-sm btn-outline-secondary"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            <span className="small text-muted">
              Page {page} of {pages} ({total} businesses)
            </span>
            <button
              className="btn btn-sm btn-outline-secondary"
              disabled={page === pages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        )}

        {/* Create / Edit Modal */}
        {showModal && (
          <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
            <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
              <div className="modal-content border-0 shadow">
                <div className="modal-header">
                  <h5 className="modal-title fw-bold">
                    {isEditing ? 'Edit Business Details' : 'Add New Business'}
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
                        <label className="form-label small fw-semibold">Business Name *</label>
                        <input
                          type="text"
                          className={`form-control ${formErrors.name ? 'is-invalid' : ''}`}
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="e.g. Nexus Innovations"
                        />
                        {formErrors.name && <div className="invalid-feedback">{formErrors.name}</div>}
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Industry Type *</label>
                        <select
                          className="form-select"
                          value={formData.type}
                          onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                        >
                          {businessTypes.map((t) => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Email Address *</label>
                        <input
                          type="email"
                          className={`form-control ${formErrors.email ? 'is-invalid' : ''}`}
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="contact@business.com"
                        />
                        {formErrors.email && <div className="invalid-feedback">{formErrors.email}</div>}
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Phone Number *</label>
                        <input
                          type="text"
                          className={`form-control ${formErrors.phone ? 'is-invalid' : ''}`}
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          placeholder="+1-555-0100"
                        />
                        {formErrors.phone && <div className="invalid-feedback">{formErrors.phone}</div>}
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Website</label>
                        <input
                          type="text"
                          className="form-control"
                          value={formData.website}
                          onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                          placeholder="https://example.com"
                        />
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Status</label>
                        <select
                          className="form-select"
                          value={formData.status}
                          onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                        >
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                          <option value="Pending">Pending</option>
                        </select>
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Annual Revenue ($)</label>
                        <input
                          type="number"
                          className={`form-control ${formErrors.revenue ? 'is-invalid' : ''}`}
                          value={formData.revenue}
                          onChange={(e) => setFormData({ ...formData, revenue: e.target.value })}
                          placeholder="e.g. 500000"
                        />
                        {formErrors.revenue && <div className="invalid-feedback">{formErrors.revenue}</div>}
                      </div>

                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold">Employees Count</label>
                        <input
                          type="number"
                          className={`form-control ${formErrors.employees ? 'is-invalid' : ''}`}
                          value={formData.employees}
                          onChange={(e) => setFormData({ ...formData, employees: e.target.value })}
                          placeholder="e.g. 45"
                        />
                        {formErrors.employees && <div className="invalid-feedback">{formErrors.employees}</div>}
                      </div>

                      <div className="col-12">
                        <label className="form-label small fw-semibold">Description</label>
                        <textarea
                          rows={2}
                          className="form-control"
                          value={formData.description}
                          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                          placeholder="Overview of business products, services and mission..."
                        />
                      </div>

                      <div className="col-12">
                        <label className="form-label small fw-semibold">Street Address</label>
                        <input
                          type="text"
                          className="form-control"
                          value={formData.address.street}
                          onChange={(e) => setFormData({ ...formData, address: { ...formData.address, street: e.target.value } })}
                          placeholder="123 Commerce St"
                        />
                      </div>

                      <div className="col-12 col-md-4">
                        <label className="form-label small fw-semibold">City</label>
                        <input
                          type="text"
                          className="form-control"
                          value={formData.address.city}
                          onChange={(e) => setFormData({ ...formData, address: { ...formData.address, city: e.target.value } })}
                          placeholder="San Francisco"
                        />
                      </div>

                      <div className="col-6 col-md-4">
                        <label className="form-label small fw-semibold">State</label>
                        <input
                          type="text"
                          className="form-control"
                          value={formData.address.state}
                          onChange={(e) => setFormData({ ...formData, address: { ...formData.address, state: e.target.value } })}
                          placeholder="CA"
                        />
                      </div>

                      <div className="col-6 col-md-4">
                        <label className="form-label small fw-semibold">ZIP Code</label>
                        <input
                          type="text"
                          className="form-control"
                          value={formData.address.zip}
                          onChange={(e) => setFormData({ ...formData, address: { ...formData.address, zip: e.target.value } })}
                          placeholder="94105"
                        />
                      </div>

                      <div className="col-12">
                        <label className="form-label small fw-semibold">Tags (comma-separated)</label>
                        <input
                          type="text"
                          className="form-control"
                          value={formData.tags}
                          onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                          placeholder="SaaS, Enterprise, Cloud"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-light" onClick={() => setShowModal(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                      {submitting ? 'Saving...' : isEditing ? 'Update Business' : 'Create Business'}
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

export default Businesses;

