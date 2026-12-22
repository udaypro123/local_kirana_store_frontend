import { Link, NavLink } from 'react-router-dom';
import { useLanguage } from '@/shared/contexts/LanguageContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import adminNavigation from '@/features/admin/navigation';
import businessNavigation from '@/features/business/navigation';
import customerNavigation from '@/features/customer/navigation';
import supplierNavigation from '@/features/supplier/navigation';
import { LogOut, X, Store } from 'lucide-react';

export default function Sidebar({ open, onClose }) {
  const { t } = useLanguage();
  const { user, logout } = useAuth();

  let navItems = businessNavigation;
  if (user?.role === 'admin') navItems = adminNavigation;
  else if (user?.role === 'customer') navItems = customerNavigation;
  else if (user?.supplierProfile) navItems = supplierNavigation;
  else if (user?.role === 'staff') {
    navItems = businessNavigation.filter((item) => (
      !item.permission
        ? item.roles?.includes('shopOwner') ? false : true
        : user.permissions?.includes(item.permission)
    ));
  }
  navItems = navItems.filter((item) => !item.roles || item.roles.includes(user?.role));

  return (
    <aside className={`
      sidebar-shell fixed inset-y-0 left-0 z-30 w-64 bg-[color:var(--surface-elevated-light)] dark:bg-[color:var(--surface-elevated-dark)] border-r border-[color:var(--panel-border-light)] dark:border-[color:var(--panel-border-dark)] backdrop-blur
      transform transition-transform duration-200 ease-in-out
      flex h-screen flex-col overflow-hidden md:relative md:translate-x-0
      ${open ? 'translate-x-0' : '-translate-x-full'}
    `}>
      {/* Logo */}
      <div className="sidebar-brand-row flex items-center justify-between h-16 px-4 border-b border-[color:var(--panel-border-light)] dark:border-[color:var(--panel-border-dark)]">
        <div className="flex items-center gap-2">
          <span className="sidebar-brand-mark">
            <Store className="h-6 w-6" />
          </span>
          <span className="text-lg font-bold text-[color:var(--brand-ember)] dark:text-[#E8F0F3]">
            {t('app_name')}
          </span>
        </div>
        <button onClick={onClose} className="md:hidden p-1 rounded-lg hover:bg-[color:var(--hover-soft-light)] dark:hover:bg-[color:var(--hover-soft-dark)]">
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="min-h-0 flex-1 overflow-y-auto p-3 space-y-1">
        {navItems.map(({ path, icon: Icon, key, action }) => (
          action ? (
            <Link
              key={`${path}-${key}`}
              to={path}
              onClick={onClose}
              className="sidebar-link"
            >
              <Icon className="h-5 w-5 flex-shrink-0" />
              <span className="text-sm">{t(key)}</span>
            </Link>
          ) : (
            <NavLink
              key={`${path}-${key}`}
              to={path}
              end={path === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'active' : ''}`
              }
            >
              <Icon className="h-5 w-5 flex-shrink-0" />
              <span className="text-sm">{t(key)}</span>
            </NavLink>
          )
        ))}
      </nav>
      <div className="shrink-0 border-t border-[color:var(--panel-border-light)] p-3 dark:border-[color:var(--panel-border-dark)]">
        <button
          type="button"
          onClick={() => {
            onClose();
            logout();
          }}
          className="sidebar-link w-full text-left text-[color:var(--danger)] hover:text-[color:var(--danger)] dark:text-[color:var(--danger)]"
        >
          <LogOut className="h-5 w-5 flex-shrink-0" />
          <span className="text-sm">{t('logout')}</span>
        </button>
      </div>
    </aside>
  );
}
