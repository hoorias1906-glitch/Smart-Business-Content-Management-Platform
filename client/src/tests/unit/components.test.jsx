import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from '../../components/ProtectedRoute';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import * as AuthContextModule from '../../context/AuthContext';

describe('Frontend Core Components Unit Tests', () => {
  describe('ProtectedRoute', () => {
    it('shows loading spinner while auth state is initializing', () => {
      vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({ user: null, loading: true });

      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <ProtectedRoute>
            <div>Private Content</div>
          </ProtectedRoute>
        </MemoryRouter>
      );

      expect(screen.getByRole('status')).toBeInTheDocument();
      expect(screen.queryByText('Private Content')).not.toBeInTheDocument();
    });

    it('redirects unauthenticated users to /login', () => {
      vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({ user: null, loading: false });

      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route path="/login" element={<div>Login Page</div>} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <div>Private Content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText('Login Page')).toBeInTheDocument();
      expect(screen.queryByText('Private Content')).not.toBeInTheDocument();
    });

    it('renders protected children when user is authenticated', () => {
      vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
        user: { name: 'Admin User', role: 'admin' },
        loading: false,
      });

      render(
        <MemoryRouter>
          <ProtectedRoute>
            <div>Private Content</div>
          </ProtectedRoute>
        </MemoryRouter>
      );

      expect(screen.getByText('Private Content')).toBeInTheDocument();
    });
  });

  describe('Navbar', () => {
    it('displays page title, user name, role, 2FA badge, and hides Redis widget', () => {
      vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
        user: { name: 'Jane Manager', role: 'manager', twoFactorEnabled: true },
      });

      render(
        <MemoryRouter>
          <Navbar title="Admin Dashboard" />
        </MemoryRouter>
      );

      expect(screen.getByText('Admin Dashboard')).toBeInTheDocument();
      expect(screen.queryByText('Redis Cache')).not.toBeInTheDocument();
      expect(screen.getByText('2FA')).toBeInTheDocument();
      expect(screen.getByText('Jane Manager')).toBeInTheDocument();
      expect(screen.getByText('manager')).toBeInTheDocument();
    });
  });

  describe('Sidebar', () => {
    it('renders menu links without Redis widget and triggers logout on Sign Out click', () => {
      const logoutMock = vi.fn();
      vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
        user: { name: 'Admin User', role: 'admin' },
        logout: logoutMock,
      });

      render(
        <MemoryRouter>
          <Sidebar />
        </MemoryRouter>
      );

      expect(screen.getByText('Admin Dashboard')).toBeInTheDocument();
      expect(screen.getByText('Business Management')).toBeInTheDocument();
      expect(screen.getByText('Content Management')).toBeInTheDocument();
      expect(screen.getByText('Customer Management')).toBeInTheDocument();
      expect(screen.getByText('User Management')).toBeInTheDocument();
      expect(screen.getByText('Security & Profile')).toBeInTheDocument();
      expect(screen.queryByText('Redis Cache')).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /sign out/i }));
      expect(logoutMock).toHaveBeenCalledOnce();
    });
  });
});
