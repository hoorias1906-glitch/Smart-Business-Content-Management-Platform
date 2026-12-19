import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../../context/AuthContext';
import Auth from '../../pages/Auth';
import Dashboard from '../../pages/Dashboard';
import Businesses from '../../pages/Businesses';
import ContentManagement from '../../pages/Content';
import Customers from '../../pages/Customers';
import Settings from '../../pages/Settings';
import UsersPage from '../../pages/Users';
import api from '../../api/axios';

vi.mock('../../api/axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
  },
}));

describe('Frontend Pages & API Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  describe('Auth & 2FA Flow Integration', () => {
    it('autofills demo admin credentials and logs into dashboard', async () => {
      api.post.mockResolvedValueOnce({
        data: {
          requiresTwoFactor: false,
          data: {
            user: { _id: '1', name: 'Admin User', email: 'admin@sbcmp.com', role: 'admin' },
            token: 'jwt_token_123',
          },
        },
      });

      render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/login']}>
            <Routes>
              <Route path="/login" element={<Auth />} />
              <Route path="/dashboard" element={<div>Dashboard Screen</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );

      fireEvent.click(screen.getByRole('button', { name: /autofill/i }));
      fireEvent.click(screen.getByRole('button', { name: /sign in to dashboard/i }));

      await waitFor(() => {
        expect(api.post).toHaveBeenCalledWith('/auth/login', {
          email: 'admin@sbcmp.com',
          password: 'admin123',
        });
        expect(screen.getByText('Dashboard Screen')).toBeInTheDocument();
      });
      expect(localStorage.getItem('token')).toBe('jwt_token_123');
    });

    it('handles two-factor authentication prompt and completes verification', async () => {
      api.post
        .mockResolvedValueOnce({
          data: {
            requiresTwoFactor: true,
            data: {
              tempToken: 'temp_2fa_jwt',
              user: { _id: '1', name: '2FA User', email: '2fa@sbcmp.com', role: 'admin' },
            },
          },
        })
        .mockResolvedValueOnce({
          data: {
            data: {
              user: { _id: '1', name: '2FA User', email: '2fa@sbcmp.com', role: 'admin', twoFactorEnabled: true },
              token: 'full_jwt_after_2fa',
            },
          },
        });

      render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/login']}>
            <Routes>
              <Route path="/login" element={<Auth />} />
              <Route path="/dashboard" element={<div>Dashboard Screen</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      );

      fireEvent.click(screen.getByRole('button', { name: /autofill/i }));
      fireEvent.click(screen.getByRole('button', { name: /sign in to dashboard/i }));

      await waitFor(() => {
        expect(screen.getByText('Two-Factor Verification')).toBeInTheDocument();
      });

      fireEvent.change(screen.getByPlaceholderText(/123456/i), {
        target: { value: '654321' },
      });
      fireEvent.click(screen.getByRole('button', { name: /verify & sign in/i }));

      await waitFor(() => {
        expect(api.post).toHaveBeenCalledWith('/auth/2fa/verify-login', {
          tempToken: 'temp_2fa_jwt',
          code: '654321',
        });
        expect(screen.getByText('Dashboard Screen')).toBeInTheDocument();
      });
      expect(localStorage.getItem('token')).toBe('full_jwt_after_2fa');
    });

    it('renders API error alert when login fails', async () => {
      api.post.mockRejectedValueOnce({
        response: { data: { message: 'Invalid email or password' } },
      });

      render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/login']}>
            <Auth />
          </MemoryRouter>
        </AuthProvider>
      );

      fireEvent.click(screen.getByRole('button', { name: /autofill/i }));
      fireEvent.click(screen.getByRole('button', { name: /sign in to dashboard/i }));

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password');
      });
    });
  });

  describe('Dashboard Integration', () => {
    it('fetches /dashboard/stats and renders KPIs without displaying Redis widgets', async () => {
      localStorage.setItem('user', JSON.stringify({ name: 'Admin User', role: 'admin' }));
      api.get.mockResolvedValueOnce({
        data: {
          fromCache: true,
          responseTimeMs: 1,
          data: {
            stats: {
              totalBusinesses: 8,
              activeBusinesses: 6,
              totalContent: 8,
              publishedContent: 5,
              totalCustomers: 10,
              activeCustomers: 5,
              totalRevenue: 16590000,
            },
            recentBusinesses: [
              { _id: 'b1', name: 'TechNova Solutions', type: 'Technology', status: 'Active', revenue: 2850000 },
            ],
            recentCustomers: [
              { _id: 'c1', firstName: 'Alice', lastName: 'Johnson', email: 'alice@email.com', status: 'VIP', createdAt: '2025-01-01T00:00:00.000Z' },
            ],
            charts: {
              contentByStatus: [{ _id: 'Published', count: 5 }],
              businessByType: [{ _id: 'Technology', count: 2 }],
            },
            topBusinessesByRevenue: [
              { _id: 'b1', name: 'TechNova Solutions', type: 'Technology', revenue: 2850000 },
            ],
          },
        },
      });

      render(
        <AuthProvider>
          <MemoryRouter>
            <Dashboard />
          </MemoryRouter>
        </AuthProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('$16,590,000')).toBeInTheDocument();
        expect(screen.getAllByText('TechNova Solutions').length).toBeGreaterThanOrEqual(1);
        expect(screen.queryByText(/Redis Cache/i)).not.toBeInTheDocument();
      });
    });
  });

  describe('Businesses CRUD & Validation Integration', () => {
    it('loads businesses list, validates empty modal form, and creates a new business', async () => {
      localStorage.setItem('user', JSON.stringify({ name: 'Admin User', role: 'admin' }));
      api.get.mockResolvedValue({
        data: {
          data: {
            businesses: [
              {
                _id: 'b1',
                name: 'GreenLeaf Retail',
                type: 'Retail',
                email: 'contact@greenleaf.com',
                phone: '+1-555-0202',
                status: 'Active',
                revenue: 1420000,
                employees: 210,
              },
            ],
            total: 1,
            pages: 1,
          },
        },
      });
      api.post.mockResolvedValueOnce({ data: { success: true } });

      render(
        <AuthProvider>
          <MemoryRouter>
            <Businesses />
          </MemoryRouter>
        </AuthProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('GreenLeaf Retail')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /add business/i }));
      fireEvent.click(screen.getByRole('button', { name: /create business/i }));
      expect(screen.getByText('Business name is required')).toBeInTheDocument();
      expect(api.post).not.toHaveBeenCalled();

      fireEvent.change(screen.getByPlaceholderText(/e\.g\. Nexus Innovations/i), {
        target: { value: 'New Venture' },
      });
      fireEvent.change(screen.getByPlaceholderText(/contact@business\.com/i), {
        target: { value: 'hello@newventure.com' },
      });
      fireEvent.change(screen.getByPlaceholderText(/\+1-555-0100/i), {
        target: { value: '+1-555-1234' },
      });
      fireEvent.click(screen.getByRole('button', { name: /create business/i }));

      await waitFor(() => {
        expect(api.post).toHaveBeenCalledWith(
          '/businesses',
          expect.objectContaining({
            name: 'New Venture',
            email: 'hello@newventure.com',
            phone: '+1-555-1234',
          })
        );
        expect(screen.getByText('Business created successfully!')).toBeInTheDocument();
      });
    });
  });

  describe('Settings (2FA Setup) & Admin Users Integration', () => {
    it('sets up 2FA and enables it from Security & Profile settings', async () => {
      localStorage.setItem(
        'user',
        JSON.stringify({ _id: '1', name: 'Admin User', email: 'admin@sbcmp.com', role: 'admin', twoFactorEnabled: false })
      );
      api.post
        .mockResolvedValueOnce({
          data: {
            data: { secret: 'JBSWY3DPEHPK3PXP', otpauthUrl: 'otpauth://totp/SBCMP:admin@sbcmp.com?secret=JBSWY3DPEHPK3PXP' },
          },
        })
        .mockResolvedValueOnce({
          data: {
            data: {
              user: { _id: '1', name: 'Admin User', email: 'admin@sbcmp.com', role: 'admin', twoFactorEnabled: true },
              backupCodes: ['ABCD-1234', 'EFGH-5678'],
            },
          },
        });

      render(
        <AuthProvider>
          <MemoryRouter>
            <Settings />
          </MemoryRouter>
        </AuthProvider>
      );

      fireEvent.click(screen.getByRole('button', { name: /setup 2-factor authentication/i }));
      await waitFor(() => {
        expect(screen.getByText('JBSWY3DPEHPK3PXP')).toBeInTheDocument();
      });

      fireEvent.change(screen.getByPlaceholderText('123456'), { target: { value: '123456' } });
      fireEvent.click(screen.getByRole('button', { name: /verify & enable 2fa/i }));

      await waitFor(() => {
        expect(screen.getByText('ABCD-1234')).toBeInTheDocument();
      });
    });

    it('renders Admin Users management table', async () => {
      localStorage.setItem('user', JSON.stringify({ _id: '1', name: 'Admin User', role: 'admin' }));
      api.get.mockResolvedValueOnce({
        data: {
          data: {
            users: [{ _id: '2', name: 'Bob Editor', email: 'bob@sbcmp.com', role: 'editor', isActive: true, twoFactorEnabled: false }],
            total: 1,
            pages: 1,
          },
        },
      });

      render(
        <AuthProvider>
          <MemoryRouter>
            <UsersPage />
          </MemoryRouter>
        </AuthProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('Bob Editor')).toBeInTheDocument();
        expect(screen.getByText('bob@sbcmp.com')).toBeInTheDocument();
      });
    });
  });

  describe('Content & Customers Pages Integration', () => {
    it('loads content items and triggers like & view modal actions', async () => {
      localStorage.setItem('user', JSON.stringify({ name: 'Admin User', role: 'admin' }));
      api.get
        .mockResolvedValueOnce({ data: { data: { businesses: [{ _id: 'b1', name: 'TechNova', type: 'Technology' }] } } })
        .mockResolvedValueOnce({
          data: {
            data: {
              content: [
                {
                  _id: 'cnt1',
                  title: 'AI in Operations',
                  type: 'Article',
                  category: 'Tech',
                  status: 'Published',
                  excerpt: 'AI guide',
                  views: 42,
                  likes: 7,
                  tags: ['AI'],
                  business: { _id: 'b1', name: 'TechNova' },
                  createdAt: '2025-01-01T00:00:00.000Z',
                },
              ],
              total: 1,
              pages: 1,
            },
          },
        });
      api.patch.mockResolvedValueOnce({ data: { data: { content: { _id: 'cnt1', likes: 8 } } } });

      render(
        <AuthProvider>
          <MemoryRouter>
            <ContentManagement />
          </MemoryRouter>
        </AuthProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('AI in Operations')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTitle('Like Content'));
      await waitFor(() => {
        expect(api.patch).toHaveBeenCalledWith('/content/cnt1/like');
        expect(screen.getByText('8')).toBeInTheDocument();
      });
    });

    it('loads customers directory and displays VIP customer metrics', async () => {
      localStorage.setItem('user', JSON.stringify({ name: 'Admin User', role: 'admin' }));
      api.get
        .mockResolvedValueOnce({ data: { data: { businesses: [{ _id: 'b1', name: 'TechNova', type: 'Technology' }] } } })
        .mockResolvedValueOnce({
          data: {
            data: {
              customers: [
                {
                  _id: 'cust1',
                  firstName: 'Alice',
                  lastName: 'Johnson',
                  email: 'alice@example.com',
                  company: 'Johnson Co',
                  status: 'VIP',
                  source: 'Referral',
                  totalPurchases: 12,
                  totalSpent: 48500,
                  business: { _id: 'b1', name: 'TechNova' },
                },
              ],
              total: 1,
              pages: 1,
            },
          },
        });

      render(
        <AuthProvider>
          <MemoryRouter>
            <Customers />
          </MemoryRouter>
        </AuthProvider>
      );

      await waitFor(() => {
        expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
        expect(screen.getByText('alice@example.com')).toBeInTheDocument();
        expect(screen.getByText('$48,500')).toBeInTheDocument();
      });
    });
  });
});
