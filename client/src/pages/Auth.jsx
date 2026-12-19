import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Briefcase, Eye, EyeOff, Lock, Mail, User, ShieldCheck, KeyRound, ArrowLeft } from 'lucide-react';

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [twoFactorStep, setTwoFactorStep] = useState(false);
  const [tempToken, setTempToken] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'editor',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, verifyTwoFactor, register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (twoFactorStep) {
        await verifyTwoFactor(tempToken, twoFactorCode);
        navigate('/dashboard');
        return;
      }

      if (isLogin) {
        const result = await login(formData.email, formData.password);
        if (result?.requiresTwoFactor) {
          setTempToken(result.tempToken);
          setTwoFactorStep(true);
          setTwoFactorCode('');
          return;
        }
      } else {
        await register(formData.name, formData.email, formData.password, formData.role);
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Quick fill for demo
  const fillDemoAdmin = () => {
    setFormData({ name: '', email: 'admin@sbcmp.com', password: 'admin123', role: 'admin' });
    setIsLogin(true);
    setTwoFactorStep(false);
    setError('');
  };

  return (
    <div className="auth-wrapper d-flex align-items-center justify-content-center min-vh-100">
      <div className="auth-card card shadow-lg border-0 p-4 p-md-5">
        {/* Header */}
        <div className="text-center mb-4">
          <div className="auth-logo-badge mx-auto mb-3">
            {twoFactorStep ? (
              <KeyRound size={32} className="text-white" />
            ) : (
              <Briefcase size={32} className="text-white" />
            )}
          </div>
          <h3 className="fw-bold text-dark">
            {twoFactorStep
              ? 'Two-Factor Verification'
              : isLogin
                ? 'Welcome Back'
                : 'Create Account'}
          </h3>
          <p className="text-muted small">
            {twoFactorStep
              ? 'Enter the 6-digit code from your authenticator app or a backup recovery code'
              : isLogin
                ? 'Enter your credentials to access the SBCMP platform'
                : 'Sign up to manage businesses, content & customers'}
          </p>
        </div>

        {/* Demo Alert Box */}
        {isLogin && !twoFactorStep && (
          <div className="alert alert-info py-2 px-3 mb-3 small d-flex justify-content-between align-items-center">
            <div>
              <span className="fw-bold">Demo:</span> <code>admin@sbcmp.com</code> / <code>admin123</code>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-outline-primary py-0 px-2"
              onClick={fillDemoAdmin}
            >
              Autofill
            </button>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="alert alert-danger py-2 small mb-3" role="alert">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {twoFactorStep ? (
            <div className="mb-3">
              <label className="form-label small fw-semibold">6-Digit Code or Backup Code</label>
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0">
                  <KeyRound size={16} className="text-muted" />
                </span>
                <input
                  type="text"
                  name="twoFactorCode"
                  className="form-control border-start-0 text-center fw-semibold font-monospace"
                  placeholder="123456 or ABCD-1234"
                  value={twoFactorCode}
                  onChange={(e) => {
                    setTwoFactorCode(e.target.value);
                    setError('');
                  }}
                  required
                  autoFocus
                />
              </div>
              <button
                type="button"
                className="btn btn-link btn-sm p-0 mt-2 text-decoration-none d-inline-flex align-items-center gap-1"
                onClick={() => {
                  setTwoFactorStep(false);
                  setTempToken('');
                  setTwoFactorCode('');
                  setError('');
                }}
              >
                <ArrowLeft size={14} />
                <span>Back to password login</span>
              </button>
            </div>
          ) : (
            <>
              {!isLogin && (
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Full Name</label>
                  <div className="input-group">
                    <span className="input-group-text bg-light border-end-0">
                      <User size={16} className="text-muted" />
                    </span>
                    <input
                      type="text"
                      name="name"
                      className="form-control border-start-0"
                      placeholder="e.g. John Doe"
                      value={formData.name}
                      onChange={handleChange}
                      required={!isLogin}
                      minLength={2}
                    />
                  </div>
                </div>
              )}

              <div className="mb-3">
                <label className="form-label small fw-semibold">Email Address</label>
                <div className="input-group">
                  <span className="input-group-text bg-light border-end-0">
                    <Mail size={16} className="text-muted" />
                  </span>
                  <input
                    type="email"
                    name="email"
                    className="form-control border-start-0"
                    placeholder="name@company.com"
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label small fw-semibold">Password</label>
                <div className="input-group">
                  <span className="input-group-text bg-light border-end-0">
                    <Lock size={16} className="text-muted" />
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    className="form-control border-start-0 border-end-0"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    className="btn btn-light border border-start-0"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff size={16} className="text-muted" /> : <Eye size={16} className="text-muted" />}
                  </button>
                </div>
              </div>

              {!isLogin && (
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Platform Role</label>
                  <div className="input-group">
                    <span className="input-group-text bg-light border-end-0">
                      <ShieldCheck size={16} className="text-muted" />
                    </span>
                    <select
                      name="role"
                      className="form-select border-start-0"
                      value={formData.role}
                      onChange={handleChange}
                    >
                      <option value="editor">Editor</option>
                      <option value="manager">Manager</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                </div>
              )}
            </>
          )}

          <button
            type="submit"
            className="btn btn-primary w-100 py-2 fw-semibold mt-2"
            disabled={loading}
          >
            {loading ? (
              <span className="spinner-border spinner-border-sm me-2" role="status" />
            ) : null}
            {twoFactorStep
              ? 'Verify & Sign In'
              : isLogin
                ? 'Sign In to Dashboard'
                : 'Create Free Account'}
          </button>
        </form>

        {/* Toggle Mode */}
        {!twoFactorStep && (
          <div className="text-center mt-4 pt-2 border-top">
            <p className="text-muted small mb-0">
              {isLogin ? "Don't have an account?" : 'Already registered?'}
              <button
                type="button"
                className="btn btn-link btn-sm p-0 ms-1 fw-semibold text-decoration-none"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setError('');
                }}
              >
                {isLogin ? 'Sign Up' : 'Sign In'}
              </button>
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Auth;
