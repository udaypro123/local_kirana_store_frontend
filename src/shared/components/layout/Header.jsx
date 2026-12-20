import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import { useRealtime } from '@/shared/contexts/RealtimeContext';
import ThemeSwitcher from '@/shared/components/ThemeSwitcher';
import api from '@/shared/api/axios';
import toast from 'react-hot-toast';
import { Bell, CheckCheck, Globe, Menu } from 'lucide-react';

export default function Header({ onMenuClick }) {
  const { user } = useAuth();
  const { t, lang, toggleLanguage } = useLanguage();
  const socket = useRealtime();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      const response = await api.get('/notifications');
      setNotifications(response.data.data.notifications || []);
      setUnreadCount(response.data.data.unreadCount || 0);
    } catch {
      toast.error(translateText("Failed to load notifications"), {
        id: 'notifications-load-error'
      });
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!socket) return undefined;
    const handleNotification = (notification) => {
      setNotifications((current) => [
        notification,
        ...current.filter((item) => item._id !== notification._id)
      ].slice(0, 50));
      setUnreadCount((count) => count + 1);
    };
    socket.on('notification:new', handleNotification);
    return () => socket.off('notification:new', handleNotification);
  }, [socket]);

  const openNotification = async (notification) => {
    if (!notification.readAt) {
      try {
        await api.patch(`/notifications/${notification._id}/read`);
        setNotifications((current) => current.map((item) => (
          item._id === notification._id ? { ...item, readAt: new Date().toISOString() } : item
        )));
        setUnreadCount((count) => Math.max(0, count - 1));
      } catch {
        toast.error(lang === 'hi' ? 'सूचना पढ़ी नहीं जा सकी' : translateText("Could not mark notification as read"));
      }
    }
    setOpen(false);
    navigate(notification.link || '/');
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      const readAt = new Date().toISOString();
      setNotifications((current) => current.map((item) => ({ ...item, readAt })));
      setUnreadCount(0);
    } catch {
      toast.error(lang === 'hi' ? 'सूचनाएँ अपडेट नहीं हो सकीं' : translateText("Could not update notifications"));
    }
  };

  return (
    <header className="relative z-50 h-16 shrink-0 bg-[color:var(--surface-elevated-light)] dark:bg-[color:var(--surface-elevated-dark)] border-b border-[color:var(--panel-border-light)] dark:border-[color:var(--panel-border-dark)] backdrop-blur flex items-center justify-between px-4 no-print">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          aria-label={translateText("Open navigation")}
          className="p-2 rounded-lg hover:bg-[color:var(--hover-soft-light)] dark:hover:bg-[color:var(--hover-soft-dark)] md:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h2 className="text-sm font-medium text-[color:var(--muted-text)] dark:text-[#A0B4BC] hidden sm:block">
          {t('welcome')},{' '}
          <span className="text-[color:var(--brand-ember)] dark:text-[#E8F0F3] font-semibold">{user?.name}</span>
        </h2>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={toggleLanguage}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-[color:var(--btn-secondary-bg)] dark:bg-[#1A2830] hover:bg-[color:var(--btn-secondary-hover)] dark:hover:bg-[#243640] transition-colors"
        >
          <Globe className="h-3.5 w-3.5" />
          {lang === 'hi' ? translateText("EN") : translateText("HI")}
        </button>

        <ThemeSwitcher />

        <div className="relative">
          <button
            type="button"
            aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
            className="relative rounded-lg p-2 hover:bg-[color:var(--hover-soft-light)] dark:hover:bg-[color:var(--hover-soft-dark)]"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[color:var(--danger)] px-1 text-[10px] font-bold text-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {open && (
            <>
              <button
                type="button"
                aria-label={translateText("Close notifications")}
                className="fixed inset-0 z-30 cursor-default"
                onClick={() => setOpen(false)}
              />
              <section className="absolute right-0 z-50 mt-2 w-[min(24rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-900">
                <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 dark:border-gray-800">
                  <h3 className="font-semibold">{lang === 'hi' ? 'सूचनाएँ' : translateText("Notifications")}</h3>
                  <button
                    type="button"
                    onClick={markAllRead}
                    disabled={!unreadCount}
                    className="flex items-center gap-1 text-xs text-primary-600 disabled:opacity-50"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    {lang === 'hi' ? 'सब पढ़ें' : translateText("Mark all read")}
                  </button>
                </div>
                <div className="max-h-[min(70vh,26rem)] overflow-y-auto">
                  {notifications.length ? notifications.map((notification) => (
                    <button
                      type="button"
                      key={notification._id}
                      onClick={() => openNotification(notification)}
                      className={`block w-full border-b border-gray-100 px-4 py-3 text-left last:border-b-0 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800 ${notification.readAt ? '' : 'bg-primary-50/60 dark:bg-primary-900/10'}`}
                    >
                      <span className="flex items-start gap-2">
                        {!notification.readAt && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary-600" />}
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold">{notification.title}</span>
                          <span className="mt-0.5 block text-xs text-gray-600 dark:text-gray-300">{notification.body}</span>
                          <span className="mt-1 block text-[11px] text-gray-400">
                            {new Date(notification.createdAt).toLocaleString()}
                          </span>
                        </span>
                      </span>
                    </button>
                  )) : (
                    <p className="px-4 py-8 text-center text-sm text-gray-500">
                      {lang === 'hi' ? 'अभी कोई सूचना नहीं है' : translateText("You are all caught up")}
                    </p>
                  )}
                </div>
              </section>
            </>
          )}
        </div>

      </div>
    </header>
  );
}
