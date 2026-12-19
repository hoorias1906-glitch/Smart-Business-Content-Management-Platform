import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';

const Layout = () => {
  return (
    <div className="d-flex min-vh-100">
      {/* Fixed Sidebar */}
      <Sidebar />
      {/* Main Content Area */}
      <div className="flex-grow-1 overflow-auto main-content-wrapper">
        <Outlet />
      </div>
    </div>
  );
};

export default Layout;

