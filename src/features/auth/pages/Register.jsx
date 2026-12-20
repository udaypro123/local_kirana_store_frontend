import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import { Eye, EyeOff, LockKeyhole, Phone, UserRound } from 'lucide-react';
import AuthLayout from '@/shared/components/auth/AuthLayout';
import signUpIcon from '@/shared/assets/signUpIcon.png';
import toast from 'react-hot-toast';

export default function Register() {
  const { register, user } = useAuth();
  const { t } = useLanguage();
  const [form, setForm] = useState({ name: '', phone: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  if (user) return <Navigate to="/" />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const registered = await register(form);
      if (!registered) return;
    } catch (error) {
      toast.error(error?.response?.data?.message || translateText("Registration failed"));
    } finally {
      setLoading(false);
    }
  };

  const update = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  return (
    <AuthLayout page="register">
      <div className="auth-heading">
        <img className="auth-heading-icon auth-register-heading-icon" src={signUpIcon} alt="" width="150" height="150" />
        <h2>{translateText("Create your account")}</h2>
        <p>{translateText("Let's get started. Fill in your details below.")}</p>
      </div>

      <form onSubmit={handleSubmit} className="auth-form auth-register-form">
        <div className="auth-field">
          <label htmlFor="register-name">{t('name')}</label>
          <div className="auth-input-wrap">
            <span className="auth-input-icon"><UserRound size={14} /></span>
            <input
              id="register-name"
              type="text"
              className="input-field"
              placeholder={translateText("Enter your full name")}
              autoComplete="name"
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
              required
            />
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="register-phone">{t('phone')}</label>
          <div className="auth-input-wrap">
            <span className="auth-input-icon"><Phone size={14} /></span>
            <input
              id="register-phone"
              type="tel"
              className="input-field"
              placeholder={translateText("Enter your 10-digit phone number")}
              autoComplete="tel"
              value={form.phone}
              onChange={(e) => update('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
              required
              maxLength={10}
            />
          </div>
        </div>

        <div className="auth-field auth-password-field">
          <label htmlFor="register-password">{t('password')}</label>
          <div className="auth-input-wrap">
            <span className="auth-input-icon"><LockKeyhole size={14} /></span>
            <input
              id="register-password"
              type={showPass ? "text" : "password"}
              className="input-field auth-password-input w-full"
              placeholder={translateText("Create a password (at least 6 characters)")}
              autoComplete="new-password"
              minLength={6}
              value={form.password}
              onChange={(e) => update('password', e.target.value)}
              required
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

        <label className="auth-checkbox-row">
          <input type="checkbox" required />
          <span>{translateText("I agree to use kiranaGo responsibly and keep my account details secure.")}</span>
        </label>

        <button type="submit" disabled={loading} className="btn-primary auth-submit w-full">
          {loading ? t('loading') : translateText("Create account")}
        </button>

        <div className="auth-divider">{translateText("or")}</div>

        <p className="auth-form-switch">{translateText("Already have an account ? ")}{' '}
          <Link to="/login" className="auth-inline-link">{t('login')}</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
