import { useAuth } from '@/shared/contexts/AuthContext';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import { Store, LogOut, User } from 'lucide-react';

export default function CustomerPortal() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="card">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-primary-100 dark:bg-primary-900/30">
                <Store className="h-6 w-6 text-primary-700 dark:text-primary-300" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">{t('app_name')}</h1>
                <p className="text-sm text-gray-500">{translateText("Customer Account")}</p>
              </div>
            </div>
            <button onClick={logout} className="btn-secondary flex items-center gap-2">
              <LogOut className="h-4 w-4" />
              {t('logout')}
            </button>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-2 mb-3">
            <User className="h-5 w-5 text-primary-700 dark:text-primary-300" />
            <h2 className="text-lg font-semibold">{translateText("Profile")}</h2>
          </div>
          <div className="space-y-2 text-sm">
            <p><span className="font-medium">{t('name')}:</span> {user?.name}</p>
            <p><span className="font-medium">{t('phone')}:</span> {user?.phone}</p>
            <p><span className="font-medium">{translateText("Role:")}</span> {translateText({
              admin: 'Admin',
              shopOwner: 'Shop Owner',
              staff: 'Staff',
              customer: 'Customer'
            }[user?.role] || user?.role)}</p>
          </div>
        </div>

        <div className="card">
          <p className="text-sm text-gray-600 dark:text-gray-300">{translateText("Your customer login is active. Product browsing and ordering UI can be added here.")}</p>
        </div>
      </div>
    </div>
  );
}
