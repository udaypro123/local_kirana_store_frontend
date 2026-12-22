import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, LockKeyhole, Phone, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import api from '@/shared/api/axios';
import AuthLayout from '@/shared/components/auth/AuthLayout';
import loginIcon from '@/shared/assets/loginIcon.png';

export default function Login() {
  const { login, user } = useAuth();
  const { t } = useLanguage();
  const [mode, setMode] = useState('login');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);

  const demoAccounts = [
    { roleKey: 'demo_role_admin', name: 'KiranaGo Admin', phone: '9876500001', color: 'violet' },
    { roleKey: 'demo_role_owner', name: 'Ramesh Sharma', phone: '9876500002', color: 'teal' },
    { roleKey: 'demo_role_staff', name: 'Priya Verma', phone: '9876500003', color: 'blue' },
    { roleKey: 'demo_role_supplier', name: 'Amit Supplier', phone: '9876500004', color: 'amber' },
    { roleKey: 'demo_role_customer', name: 'Sunita Gupta', phone: '9876500005', color: 'rose' }
  ];

  if (user) return <Navigate to="/" />;

  const resetForgotState = () => {
    setOtpSent(false);
    setOtp('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    await login(phone, password);
    setLoading(false);
  };

  const handleSendOtp = async () => {
    if (phone.length !== 10) {
      toast.error(translateText("Enter a valid 10-digit phone number"));
      return;
    }

    setSendingOtp(true);
    try {
      const res = await api.post('/auth/send-otp', { phone });
      setOtpSent(true);
      toast.success(res.data?.message || translateText("OTP sent successfully"));
      if (res.data?.data?.otp) {
        toast.success(`Dev OTP: ${res.data.data.otp}`);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || translateText("Failed to send OTP"));
    } finally {
      setSendingOtp(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();

    if (phone.length !== 10) {
      toast.error(translateText("Enter a valid 10-digit phone number"));
      return;
    }

    if (otp.length !== 6) {
      toast.error(translateText("Enter a valid 6-digit OTP"));
      return;
    }

    if (newPassword.length < 6) {
      toast.error(translateText("New password must be at least 6 characters"));
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error(translateText("Passwords do not match"));
      return;
    }

    setResettingPassword(true);
    try {
      await api.post('/auth/forgot-password', {
        phone,
        otp,
        newPassword
      });
      toast.success(translateText("Password reset successful. Please login."));
      setMode('login');
      setPassword('');
      resetForgotState();
    } catch (error) {
      toast.error(error.response?.data?.message || translateText("Failed to reset password"));
    } finally {
      setResettingPassword(false);
    }
  };

  const openForgotPassword = () => {
    setMode('forgot');
    setPassword('');
    resetForgotState();
  };

  const backToLogin = () => {
    setMode('login');
    resetForgotState();
  };

  return (
    <AuthLayout page="login">
      {mode === 'login' ? (
        <>
          <div className="auth-heading">
            <img className="auth-heading-icon" src={loginIcon} alt="" width="48" height="48" />
            {/* <h2>{t('login')}</h2> */}
            <p style={{marginBottom: '20px', fontSize:"14px"}}>{translateText("Sign in to pick up right where you left off.")}</p>
          </div>

          <form onSubmit={handleLoginSubmit} className="auth-form">
            <div className="auth-field">
              <label htmlFor="login-phone">{t('phone')}</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><Phone size={14} /></span>
                <input
                  id="login-phone"
                  type="tel"
                  className="input-field"
                  placeholder={translateText("Enter your 10-digit phone number")}
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  required
                  maxLength={10}
                />
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="login-password">{t('password')}</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><LockKeyhole size={14} /></span>
                <input
                  id="login-password"
                  type={showPass ? "text" : "password"}
                  className="input-field auth-password-input"
                  placeholder={translateText("Enter your password")}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((visible) => !visible)}
                  className="auth-password-toggle"
                  aria-label={showPass ? translateText("Hide password") : translateText("Show password")}
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="auth-forgot-row">
              <button type="button" onClick={openForgotPassword} className="auth-inline-button">{translateText("Forgot password?")}</button>
            </div>

            <button
              type="submit"
              disabled={loading || phone.length !== 10}
              className="btn-primary auth-submit w-full"
            >
              {loading ? t('loading') : t('login')}
            </button>

            <div className="demo-access">
              <div className="demo-access-heading">
                <span>{t('demo_access_title')}</span>
                <small>{t('demo_access_password')}</small>
              </div>
              <div className="demo-account-grid">
                {demoAccounts.map((account) => (
                  <button
                    key={account.phone}
                    type="button"
                    className={`demo-account demo-account-${account.color}`}
                    onClick={() => {
                      setPhone(account.phone);
                      setPassword('demo123456');
                    }}
                    title={translateText('Fill demo login details')}
                    aria-label={`${t(account.roleKey)}: ${account.phone}`}
                  >
                    <span className="demo-account-role">{t(account.roleKey)}</span>
                    <strong>{account.name}</strong>
                    <code>{account.phone}</code>
                  </button>
                ))}
              </div>
            </div>

            <div className="auth-divider">{translateText("or")}</div>

            <p className="auth-form-switch">{translateText("New to kiranaGo ? ")}{' '}
              <Link to="/register" className="auth-inline-link">{t('register')}</Link>
            </p>
          </form>
        </>
      ) : (
        <>
          <div className="auth-heading">
            <h2>{translateText("Reset your password")}</h2>
            <p>{translateText("Enter your registered phone number and we'll help you get back in.")}</p>
          </div>

          <form onSubmit={handleResetPassword} className="auth-form">
            <div className="auth-field">
              <label htmlFor="reset-phone">{t('phone')}</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><Phone size={14} /></span>
                <input
                  id="reset-phone"
                  type="tel"
                  className="input-field"
                  placeholder={translateText("Enter your 10-digit phone number")}
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  required
                  maxLength={10}
                />
              </div>
            </div>

            {otpSent && (
              <div className="auth-otp-fields">
                <div className="auth-field">
                  <label htmlFor="reset-otp">{translateText("One-time password")}</label>
                  <div className="auth-input-wrap">
                    <span className="auth-input-icon"><KeyRound size={14} /></span>
                    <input
                      id="reset-otp"
                      type="text"
                      className="input-field"
                      placeholder={translateText("Enter the 6-digit code")}
                      autoComplete="one-time-code"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      required
                      maxLength={6}
                    />
                  </div>
                </div>

                <div className="auth-field">
                  <label htmlFor="reset-new-password">{translateText("New password")}</label>
                  <div className="auth-input-wrap">
                    <span className="auth-input-icon"><LockKeyhole size={14} /></span>
                    <input
                      id="reset-new-password"
                      type="password"
                      className="input-field"
                      placeholder={translateText("Create a new password")}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={6}
                    />
                  </div>
                </div>

                <div className="auth-field">
                  <label htmlFor="reset-confirm-password">{translateText("Confirm new password")}</label>
                  <div className="auth-input-wrap">
                    <span className="auth-input-icon"><ShieldCheck size={14} /></span>
                    <input
                      id="reset-confirm-password"
                      type="password"
                      className="input-field"
                      placeholder={translateText("Enter your new password again")}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={6}
                    />
                  </div>
                </div>
              </div>
            )}

            {!otpSent ? (
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={sendingOtp || phone.length !== 10}
                className="btn-primary auth-submit w-full"
              >
                {sendingOtp ? translateText("Sending code...") : translateText("Send reset code")}
              </button>
            ) : (
              <>
                <button
                  type="submit"
                  disabled={resettingPassword}
                  className="btn-primary auth-submit w-full"
                >
                  {resettingPassword ? translateText("Resetting...") : translateText("Reset password")}
                </button>
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={sendingOtp}
                  className="btn-secondary w-full"
                >
                  {sendingOtp ? translateText("Sending code...") : translateText("Resend code")}
                </button>
              </>
            )}

            <button type="button" onClick={backToLogin} className="auth-inline-button">{translateText("Back to sign in")}</button>
          </form>
        </>
      )}
    </AuthLayout>
  );
}
