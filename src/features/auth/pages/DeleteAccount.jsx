import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, LogIn, ShieldAlert, Store, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { deleteAccount } from '@/features/auth/services/authService';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useLanguage } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';

export default function DeleteAccount() {
  const { user, loading, clearUser } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);

  const handleDeleteAccount = async () => {
    if (!window.confirm(t('delete_account_confirmation'))) return;

    setDeleting(true);
    try {
      await deleteAccount();
      clearUser();
      toast.success(t('delete_account_success'));
      navigate('/login', { replace: true });
    } catch {
      toast.error(t('delete_account_failed'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10 text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      <div className="mx-auto max-w-2xl">
        <Link to="/" className="mb-8 inline-flex items-center gap-2 text-lg font-bold text-primary-700 dark:text-primary-300">
          <Store className="h-6 w-6" />
          {t('app_name')}
        </Link>

        <section className="card space-y-6">
          <div>
            <h1 className="text-2xl font-bold">{t('delete_account_title')}</h1>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
              {t('delete_account_page_intro')}
            </p>
          </div>

          <div className="space-y-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <h2 className="font-semibold">{t('delete_account_soft_delete_heading')}</h2>
                <p className="mt-1 text-sm">{t('delete_account_soft_delete_details')}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Trash2 className="mt-0.5 h-5 w-5 shrink-0" />
              <p className="text-sm">{t('delete_account_data_retention')}</p>
            </div>
          </div>

          {loading ? (
            <LoadingIndicator size="small" className="py-3" />
          ) : user ? (
            <div className="space-y-4">
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {t('delete_account_signed_in_as')} <span className="font-medium text-gray-900 dark:text-gray-100">{user.name} · {user.phone}</span>
              </p>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleting}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" />
                {deleting ? t('delete_account_working') : t('delete_account_button')}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-gray-600 dark:text-gray-300">{t('delete_account_login_required')}</p>
              <Link
                to="/login"
                state={{ from: '/delete-account' }}
                className="btn-primary inline-flex items-center gap-2"
              >
                <LogIn className="h-4 w-4" />
                {t('delete_account_login_cta')}
              </Link>
            </div>
          )}

          <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-primary-700 hover:underline dark:text-primary-300">
            <ArrowLeft className="h-4 w-4" />
            {t('delete_account_back')}
          </Link>
        </section>
      </div>
    </main>
  );
}
