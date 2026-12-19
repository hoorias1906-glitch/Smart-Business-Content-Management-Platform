import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

const Navbar = ({ title }) => {
  const { user } = useAuth();

  return (
    <header className="main-navbar d-flex align-items-center justify-content-between px-4 py-3 bg-white border-bottom">
      <div className="d-flex align-items-center gap-3">
        <h5 className="mb-0 fw-bold text-dark">{title}</h5>
      </div>

      <div className="d-flex align-items-center gap-3">
        {/* User Badge linking to Profile & Security */}
        <Link
          to="/settings"
          className="d-flex align-items-center gap-2 text-decoration-none text-dark"
          title="Profile & Security Settings"
        >
          {user?.twoFactorEnabled && (
            <span className="badge bg-success-subtle text-success border border-success-subtle d-none d-sm-inline-flex align-items-center gap-1">
              <ShieldCheck size={12} />
              <span>2FA</span>
            </span>
          )}
          <div className="avatar-circle-sm">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="d-none d-md-block text-start">
            <div className="fw-semibold small lh-1">{user?.name}</div>
            <small className="text-muted text-capitalize" style={{ fontSize: '0.72rem' }}>{user?.role}</small>
          </div>
        </Link>
      </div>
    </header>
  );
};

export default Navbar;
