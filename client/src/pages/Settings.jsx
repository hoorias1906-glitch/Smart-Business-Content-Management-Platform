import { useState } from 'react';
import api from '../api/axios';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, KeyRound, Lock, User, CheckCircle, AlertCircle, Copy } from 'lucide-react';

const Settings = () => {
  const { user, updateSessionUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // 2FA states
  const [setupData, setSetupData] = useState(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [backupCodes, setBackupCodes] = useState([]);
  const [disablePassword, setDisablePassword] = useState('');

  const [message, setMessage] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  const showAlert = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await api.put('/auth/profile', { name, avatar });
      updateSessionUser(res.data.data.user);
      showAlert('success', 'Profile updated successfully!');
    } catch (err) {
      showAlert('danger', err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await api.put('/auth/change-password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      showAlert('success', 'Password changed successfully!');
    } catch (err) {
      showAlert('danger', err.response?.data?.message || 'Failed to change password');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStart2FASetup = async () => {
    try {
      setSubmitting(true);
      const res = await api.post('/auth/2fa/setup');
      setSetupData(res.data.data);
      setBackupCodes([]);
      showAlert('info', '2FA secret generated. Add it to your authenticator app and enter the 6-digit code.');
    } catch (err) {
      showAlert('danger', err.response?.data?.message || 'Failed to initialize 2FA setup');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEnable2FA = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await api.post('/auth/2fa/enable', { code: verifyCode });
      updateSessionUser(res.data.data.user);
      setBackupCodes(res.data.data.backupCodes || []);
      setSetupData(null);
      setVerifyCode('');
      showAlert('success', 'Two-Factor Authentication is now enabled!');
    } catch (err) {
      showAlert('danger', err.response?.data?.message || 'Invalid verification code');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDisable2FA = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await api.post('/auth/2fa/disable', { password: disablePassword });
      updateSessionUser(res.data.data.user);
      setDisablePassword('');
      setBackupCodes([]);
      showAlert('success', 'Two-Factor Authentication disabled.');
    } catch (err) {
      showAlert('danger', err.response?.data?.message || 'Failed to disable 2FA');
    } finally {
      setSubmitting(false);
    }
  };

  const copySecret = () => {
    if (setupData?.secret && navigator.clipboard) {
      navigator.clipboard.writeText(setupData.secret);
      showAlert('success', '2FA Secret copied to clipboard');
    }
  };

  return (
    <div className="d-flex flex-column min-vh-100 bg-light">
      <Navbar title="Security & Profile Settings" />

      <main className="p-4 flex-grow-1">
        {message.text && (
          <div className={`alert alert-${message.type} d-flex align-items-center gap-2 shadow-sm`} role="alert">
            {message.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
            <div>{message.text}</div>
          </div>
        )}

        <div className="row g-4">
          {/* Profile Settings */}
          <div className="col-12 col-lg-6">
            <div className="card border-0 shadow-sm rounded-3 p-4 h-100">
              <div className="d-flex align-items-center gap-2 mb-3">
                <User size={20} className="text-primary" />
                <h5 className="fw-bold mb-0">Profile Information</h5>
              </div>
              <form onSubmit={handleProfileSave}>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Full Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    minLength={2}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Email Address</label>
                  <input type="email" className="form-control" value={user?.email || ''} disabled />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Avatar URL (Optional)</label>
                  <input
                    type="text"
                    className="form-control"
                    value={avatar}
                    onChange={(e) => setAvatar(e.target.value)}
                    placeholder="https://example.com/avatar.png"
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-sm px-4" disabled={submitting}>
                  Save Profile
                </button>
              </form>
            </div>
          </div>

          {/* Change Password */}
          <div className="col-12 col-lg-6">
            <div className="card border-0 shadow-sm rounded-3 p-4 h-100">
              <div className="d-flex align-items-center gap-2 mb-3">
                <Lock size={20} className="text-warning" />
                <h5 className="fw-bold mb-0">Change Password</h5>
              </div>
              <form onSubmit={handleChangePassword}>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Current Password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">New Password (min 6 chars)</label>
                  <input
                    type="password"
                    className="form-control"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={6}
                  />
                </div>
                <button type="submit" className="btn btn-warning btn-sm px-4 fw-semibold" disabled={submitting}>
                  Update Password
                </button>
              </form>
            </div>
          </div>

          {/* Two-Factor Authentication */}
          <div className="col-12">
            <div className="card border-0 shadow-sm rounded-3 p-4">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                <div className="d-flex align-items-center gap-2">
                  <ShieldCheck size={22} className={user?.twoFactorEnabled ? 'text-success' : 'text-secondary'} />
                  <div>
                    <h5 className="fw-bold mb-0">Two-Factor Authentication (TOTP 2FA)</h5>
                    <small className="text-muted">
                      Protect your account with an authenticator app (Google Authenticator / Authy) and backup recovery codes.
                    </small>
                  </div>
                </div>
                <span className={`badge ${user?.twoFactorEnabled ? 'bg-success' : 'bg-secondary'}`}>
                  {user?.twoFactorEnabled ? 'Enabled' : 'Disabled'}
                </span>
              </div>

              {!user?.twoFactorEnabled ? (
                <>
                  {!setupData ? (
                    <button
                      type="button"
                      onClick={handleStart2FASetup}
                      className="btn btn-primary d-inline-flex align-items-center gap-2"
                      disabled={submitting}
                    >
                      <KeyRound size={16} />
                      <span>Setup 2-Factor Authentication</span>
                    </button>
                  ) : (
                    <div className="bg-light p-3 rounded-3 border">
                      <p className="small mb-2 fw-semibold">
                        1. Add this Base32 secret key to your authenticator app:
                      </p>
                      <div className="d-flex align-items-center gap-2 mb-3 flex-wrap">
                        <code className="bg-white px-3 py-2 rounded border fw-bold text-dark">
                          {setupData.secret}
                        </code>
                        <button type="button" onClick={copySecret} className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1">
                          <Copy size={14} />
                          <span>Copy Secret</span>
                        </button>
                      </div>
                      <p className="small text-muted mb-3 text-break">
                        OTPAuth URI: <code>{setupData.otpauthUrl}</code>
                      </p>
                      <form onSubmit={handleEnable2FA} className="d-flex align-items-end gap-2 flex-wrap">
                        <div>
                          <label className="form-label small fw-semibold">2. Enter 6-digit verification code</label>
                          <input
                            type="text"
                            className="form-control font-monospace"
                            placeholder="123456"
                            value={verifyCode}
                            onChange={(e) => setVerifyCode(e.target.value)}
                            required
                            maxLength={6}
                          />
                        </div>
                        <button type="submit" className="btn btn-success" disabled={submitting}>
                          Verify & Enable 2FA
                        </button>
                      </form>
                    </div>
                  )}
                </>
              ) : (
                <div>
                  {backupCodes.length > 0 && (
                    <div className="alert alert-warning mb-3">
                      <div className="fw-bold small mb-2">Save these one-time backup recovery codes safely:</div>
                      <div className="d-flex flex-wrap gap-2">
                        {backupCodes.map((c) => (
                          <code key={c} className="bg-white px-2 py-1 rounded border text-dark">
                            {c}
                          </code>
                        ))}
                      </div>
                    </div>
                  )}
                  <form onSubmit={handleDisable2FA} className="d-flex align-items-end gap-2 flex-wrap">
                    <div>
                      <label className="form-label small fw-semibold">Confirm password to disable 2FA</label>
                      <input
                        type="password"
                        className="form-control"
                        placeholder="Current password"
                        value={disablePassword}
                        onChange={(e) => setDisablePassword(e.target.value)}
                        required
                      />
                    </div>
                    <button type="submit" className="btn btn-outline-danger" disabled={submitting}>
                      Disable 2FA
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Settings;
