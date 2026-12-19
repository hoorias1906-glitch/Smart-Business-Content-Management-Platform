import { useState, useEffect } from 'react';
import api from '../api/axios';
import Navbar from '../components/Navbar';
import {
  FileText,
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  Eye,
  Heart,
  Calendar,
  Building2,
  CheckCircle,
  Tag,
  BookOpen,
} from 'lucide-react';

const contentTypes = [
  'Article',
  'Blog Post',
  'Video',
  'Infographic',
  'Newsletter',
  'Social Media',
  'Press Release',
  'Case Study',
  'Whitepaper',
];

const initialFormState = {
  title: '',
  type: 'Article',
  category: 'General',
  body: '',
  excerpt: '',
  status: 'Draft',
  business: '',
  tags: '',
};

const ContentManagement = () => {
  const [contents, setContents] = useState([]);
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
  const [typeFilter, setTypeFilter] = useState('');
  const [businessFilter, setBusinessFilter] = useState('');

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [formData, setFormData] = useState(initialFormState);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [viewingItem, setViewingItem] = useState(null);

  useEffect(() => {
    fetchBusinessesList();
  }, []);

  useEffect(() => {
    fetchContent();
  }, [page, search, statusFilter, typeFilter, businessFilter]);

  const fetchBusinessesList = async () => {
    try {
      const res = await api.get('/businesses', { params: { limit: 100 } });
      setBusinesses(res.data.data.businesses || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchContent = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 8,
        search: search.trim(),
        status: statusFilter,
        type: typeFilter,
        business: businessFilter,
      };
      const res = await api.get('/content', { params });
      setContents(res.data.data.content);
      setTotal(res.data.data.total);
      setPages(res.data.data.pages);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch content records');
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.title.trim()) errors.title = 'Title is required';
    if (!formData.type) errors.type = 'Content type is required';
    if (!formData.excerpt.trim()) errors.excerpt = 'Summary / Excerpt is required';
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

  const handleOpenEdit = (item) => {
    setFormData({
      title: item.title || '',
      type: item.type || 'Article',
      category: item.category || 'General',
      body: item.body || '',
      excerpt: item.excerpt || '',
      status: item.status || 'Draft',
      business: item.business?._id || item.business || '',
      tags: item.tags ? item.tags.join(', ') : '',
    });
    setFormErrors({});
    setIsEditing(true);
    setCurrentId(item._id);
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
        tags: formData.tags ? formData.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      };

      if (isEditing) {
        await api.put(`/content/${currentId}`, payload);
        setSuccessMsg('Content updated successfully!');
      } else {
        await api.post('/content', payload);
        setSuccessMsg('Content created successfully!');
      }

      setShowModal(false);
      fetchContent();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setFormErrors({ submit: err.response?.data?.message || 'Operation failed' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) return;
    try {
      await api.delete(`/content/${id}`);
      setSuccessMsg('Content deleted successfully!');
      fetchContent();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete content');
    }
  };

  const handleLike = async (id) => {
    try {
      const res = await api.patch(`/content/${id}/like`);
      const updated = res.data.data.content;
      setContents((prev) => prev.map((c) => (c._id === id ? { ...c, likes: updated.likes } : c)));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to like content');
    }
  };

  const handleReadMore = async (id) => {
    try {
      const res = await api.get(`/content/${id}`);
      const item = res.data.data.content;
      setViewingItem(item);
      setContents((prev) => prev.map((c) => (c._id === id ? { ...c, views: item.views } : c)));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load content details');
    }
  };

  return (
    <div className="d-flex flex-column min-vh-100 bg-light">
      <Navbar title="Content Management" />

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
                  placeholder="Search title, excerpt..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
            </div>

            {/* Filter by Type */}
            <div className="col-6 col-md-2">
              <select
                className="form-select"
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Types</option>
                {contentTypes.map((t) => (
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
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Archived">Archived</option>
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
                <span>New Content</span>
              </button>
            </div>
          </div>
        </div>

        {/* Content List / Table */}
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status" />
          </div>
        ) : contents.length === 0 ? (
          <div className="card border-0 shadow-sm p-5 text-center rounded-3">
            <FileText size={48} className="text-muted mx-auto mb-3" />
            <h5>No content items found</h5>
            <p className="text-muted small">Try adjusting your filters or create a new article.</p>
          </div>
        ) : (
          <div className="row g-3">
            {contents.map((item) => (
              <div key={item._id} className="col-12 col-md-6 col-xl-6">
                <div className="card border-0 shadow-sm h-100 rounded-3 hover-card">
                  <div className="card-body p-4 d-flex flex-column">
                    {/* Header tags */}
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <div className="d-flex gap-2">
                        <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                          {item.type}
                        </span>
                        <span className="badge bg-light text-muted border">
                          {item.category}
                        </span>
                      </div>
                      <span className={`badge ${
                        item.status === 'Published' ? 'bg-success-subtle text-success' :
                        item.status === 'Draft' ? 'bg-warning-subtle text-warning' :
                        item.status === 'Scheduled' ? 'bg-info-subtle text-info' :
                        'bg-secondary-subtle text-secondary'
                      }`}>
                        {item.status}
                      </span>
                    </div>

                    {/* Title & Excerpt */}
                    <h5 className="fw-bold mb-2 text-dark">{item.title}</h5>
                    <p className="text-muted small mb-3 flex-grow-1">
                      {item.excerpt || item.body?.slice(0, 140) + '...'}
                    </p>

                    {/* Business & Author */}
                    <div className="d-flex align-items-center justify-content-between small text-muted mb-3 border-top pt-2">
                      <div className="d-flex align-items-center gap-1">
                        <Building2 size={14} className="text-primary" />
                        <span className="fw-medium text-dark">{item.business?.name || 'Unassigned'}</span>
                      </div>
                      <div className="d-flex align-items-center gap-1">
                        <Calendar size={14} />
                        <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {/* Tags */}
                    {item.tags?.length > 0 && (
                      <div className="d-flex flex-wrap gap-1 mb-3">
                        {item.tags.map((t, idx) => (
                          <span key={idx} className="badge bg-light text-secondary border small" style={{ fontSize: '0.68rem' }}>
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Stats & Actions */}
                    <div className="d-flex justify-content-between align-items-center pt-2 border-top">
                      <div className="d-flex align-items-center gap-3 small text-muted">
                        <span className="d-flex align-items-center gap-1">
                          <Eye size={14} />
                          {item.views || 0}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleLike(item._id)}
                          className="btn btn-sm btn-link p-0 text-decoration-none text-muted d-flex align-items-center gap-1"
                          title="Like Content"
                        >
                          <Heart size={14} className="text-danger" />
                          <span>{item.likes || 0}</span>
                        </button>
                      </div>
                      <div className="d-flex gap-2">
                        <button
                          onClick={() => handleReadMore(item._id)}
                          className="btn btn-sm btn-outline-primary d-flex align-items-center gap-1"
                        >
                          <BookOpen size={14} />
                          <span>View</span>
                        </button>
                        <button
                          onClick={() => handleOpenEdit(item)}
                          className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1"
                        >
                          <Edit size={14} />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(item._id, item.title)}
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
              Page {page} of {pages} ({total} items)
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
                    {isEditing ? 'Edit Content Item' : 'Create New Content'}
                  </h5>
                  <button type="button" className="btn-close" onClick={() => setShowModal(false)} />
                </div>
                <form onSubmit={handleSubmit}>
                  <div className="modal-body p-4">
                    {formErrors.submit && (
                      <div className="alert alert-danger py-2 small mb-3">{formErrors.submit}</div>
                    )}

                    <div className="row g-3">
                      <div className="col-12">
                        <label className="form-label small fw-semibold">Title *</label>
                        <input
                          type="text"
                          className={`form-control ${formErrors.title ? 'is-invalid' : ''}`}
                          value={formData.title}
                          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                          placeholder="e.g. 10 Strategies for Scaling Enterprise Cloud"
                        />
                        {formErrors.title && <div className="invalid-feedback">{formErrors.title}</div>}
                      </div>

                      <div className="col-12 col-md-4">
                        <label className="form-label small fw-semibold">Content Type *</label>
                        <select
                          className="form-select"
                          value={formData.type}
                          onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                        >
                          {contentTypes.map((t) => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>

                      <div className="col-12 col-md-4">
                        <label className="form-label small fw-semibold">Category</label>
                        <input
                          type="text"
                          className="form-control"
                          value={formData.category}
                          onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                          placeholder="e.g. Marketing, Tech"
                        />
                      </div>

                      <div className="col-12 col-md-4">
                        <label className="form-label small fw-semibold">Publish Status</label>
                        <select
                          className="form-select"
                          value={formData.status}
                          onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                        >
                          <option value="Draft">Draft</option>
                          <option value="Published">Published</option>
                          <option value="Scheduled">Scheduled</option>
                          <option value="Archived">Archived</option>
                        </select>
                      </div>

                      <div className="col-12">
                        <label className="form-label small fw-semibold">Associated Business</label>
                        <select
                          className="form-select"
                          value={formData.business}
                          onChange={(e) => setFormData({ ...formData, business: e.target.value })}
                        >
                          <option value="">-- Select Business (Optional) --</option>
                          {businesses.map((b) => (
                            <option key={b._id} value={b._id}>{b.name} ({b.type})</option>
                          ))}
                        </select>
                      </div>

                      <div className="col-12">
                        <label className="form-label small fw-semibold">Summary / Excerpt *</label>
                        <textarea
                          rows={2}
                          className={`form-control ${formErrors.excerpt ? 'is-invalid' : ''}`}
                          value={formData.excerpt}
                          onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                          placeholder="Brief 1-2 sentence overview for cards and meta descriptions..."
                        />
                        {formErrors.excerpt && <div className="invalid-feedback">{formErrors.excerpt}</div>}
                      </div>

                      <div className="col-12">
                        <label className="form-label small fw-semibold">Full Content Body</label>
                        <textarea
                          rows={6}
                          className="form-control"
                          value={formData.body}
                          onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                          placeholder="Full article content, paragraphs, or transcript..."
                        />
                      </div>

                      <div className="col-12">
                        <label className="form-label small fw-semibold">Tags (comma-separated)</label>
                        <input
                          type="text"
                          className="form-control"
                          value={formData.tags}
                          onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                          placeholder="Technology, AI, Innovations"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-light" onClick={() => setShowModal(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                      {submitting ? 'Saving...' : isEditing ? 'Update Content' : 'Publish Content'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Read Full Content Modal */}
        {viewingItem && (
          <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
            <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
              <div className="modal-content border-0 shadow">
                <div className="modal-header">
                  <div>
                    <h5 className="modal-title fw-bold mb-1">{viewingItem.title}</h5>
                    <small className="text-muted">
                      {viewingItem.type} • {viewingItem.category} • {viewingItem.views} views • {viewingItem.likes} likes
                    </small>
                  </div>
                  <button type="button" className="btn-close" onClick={() => setViewingItem(null)} />
                </div>
                <div className="modal-body p-4">
                  {viewingItem.excerpt && <p className="lead fs-6 text-muted">{viewingItem.excerpt}</p>}
                  <hr />
                  <p style={{ whiteSpace: 'pre-line' }}>{viewingItem.body || 'No content body provided.'}</p>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setViewingItem(null)}>
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default ContentManagement;

