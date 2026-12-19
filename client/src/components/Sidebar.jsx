import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Building2,
  FileText,
  Users,
  LogOut,
  Briefcase,
  Shield,
  UserCog,
  Settings,
} from 'lucide-react';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', label: 'Admin Dashboard', icon: LayoutDashboard },
    { to: '/businesses', label: 'Business Management', icon: Building2 },
    { to: '/content', label: 'Content Management', icon: FileText },
    { to: '/customers', label: 'Customer Management', icon: Users },
    ...(user?.role === 'admin'
      ? [{ to: '/users', label: 'User Management', icon: UserCog }]
      : []),
    { to: '/settings', label: 'Security & Profile', icon: Settings },
  ];

  return (
    <aside className="sidebar d-flex flex-column p-3 text-white">
      {/* Brand */}
      <div className="d-flex align-items-center mb-4 pb-3 border-bottom border-secondary">
        <div className="brand-icon me-2">
          <Briefcase size={26} className="text-primary" />
        </div>
        <div>
          <div className="brand-title fw-bold">SBCMP</div>
          <small className="text-muted" style={{ fontSize: '0.72rem' }}>Smart Business Platform</small>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-grow-1">
        <div className="nav-category text-muted text-uppercase mb-2" style={{ fontSize: '0.68rem', letterSpacing: '1px' }}>
          Main Menu
        </div>
        <ul className="nav flex-column gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.to} className="nav-item">
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `nav-link d-flex align-items-center justify-content-between px-3 py-2 rounded ${
                      isActive ? 'active-nav-link' : 'sidebar-nav-link'
                    }`
                  }
                >
                  <div className="d-flex align-items-center gap-3">
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="badge bg-warning text-dark font-monospace" style={{ fontSize: '0.65rem' }}>
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* User Info & Logout */}
      <div className="pt-3 border-top border-secondary">
        <div className="d-flex align-items-center gap-2 mb-3 px-2">
          <div className="avatar-circle">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="overflow-hidden">
            <div className="fw-semibold text-truncate small">{user?.name}</div>
            <div className="text-muted d-flex align-items-center gap-1" style={{ fontSize: '0.72rem' }}>
              <Shield size={10} />
              <span className="text-capitalize">{user?.role}</span>
            </div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="btn btn-outline-danger btn-sm w-100 d-flex align-items-center justify-content-center gap-2"
        >
          <LogOut size={15} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
