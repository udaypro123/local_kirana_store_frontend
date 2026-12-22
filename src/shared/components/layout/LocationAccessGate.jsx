import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, MapPin, RotateCw } from 'lucide-react';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useLanguage } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import api from '@/shared/api/axios';

export default function LocationAccessGate({ children }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const [status, setStatus] = useState('checking');
  const [retryCount, setRetryCount] = useState(0);
  const requestVersion = useRef(0);
  const locationRequired = ['customer', 'shopOwner'].includes(user?.role);
  const currentPath = location.pathname.replace(/\/+$/, '') || '/';
  const isSetupRoute = ['/settings', '/guide'].includes(currentPath);

  useEffect(() => {
    let active = true;
    const requestId = ++requestVersion.current;

    if (!locationRequired) {
      setStatus('ready');
      return () => {
        active = false;
      };
    }

    if (user.role === 'customer') {
      const savedForUser = localStorage.getItem(`kirana-location-saved:${user._id || user.id}`) === '1';
      setStatus(user.location?.coordinates?.length === 2 || savedForUser ? 'ready' : 'required');
      return () => {
        active = false;
      };
    }

    const savedForShop = localStorage.getItem(`kirana-location-saved:shop:${user._id || user.id}`) === '1';
    if (savedForShop) {
      setStatus('ready');
      return () => {
        active = false;
      };
    }

    setStatus('checking');
    api.get('/shop')
      .then((response) => {
        if (active && requestVersion.current === requestId) {
          setStatus(response.data.data?.location?.coordinates?.length === 2 ? 'ready' : 'required');
        }
      })
      .catch((error) => {
        console.error('Unable to verify shop location:', error);
        if (active && requestVersion.current === requestId) setStatus('error');
      });

    return () => {
      active = false;
    };
  }, [locationRequired, retryCount, user]);

  useEffect(() => {
    const handleLocationSaved = () => {
      requestVersion.current += 1;
      setStatus('ready');
    };

    window.addEventListener('location-saved', handleLocationSaved);
    return () => window.removeEventListener('location-saved', handleLocationSaved);
  }, []);

  if (!locationRequired || isSetupRoute || status === 'ready') return children;

  if (status === 'checking') {
    return <LoadingIndicator variant="page" size="large" className="h-full min-h-64" />;
  }

  if (status === 'error') {
    return (
      <section className="card mx-auto mt-10 max-w-xl space-y-4 text-center" role="alert">
        <h1 className="text-xl font-semibold">{t('location_status_check_failed')}</h1>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={() => setRetryCount(value => value + 1)}>
            <RotateCw className="h-4 w-4" />
            {t('retry')}
          </button>
          <Link to="/settings" className="btn-secondary">
            {t('location_open_settings')}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-required-title"
        aria-describedby="location-required-description"
        className="w-full max-w-md space-y-5 rounded-2xl bg-white p-6 text-center shadow-2xl dark:bg-gray-900"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300">
          <MapPin className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <h1 id="location-required-title" className="text-xl font-bold">
            {t('location_required_title')}
          </h1>
          <p id="location-required-description" className="text-sm text-gray-600 dark:text-gray-300">
            {t(user.role === 'customer' ? 'customer_location_required_message' : 'shop_location_required_message')}
          </p>
        </div>
        <Link to="/settings" className="btn-primary w-full text-center">
          {t('location_open_settings')}
        </Link>
        <Link to="/guide" className="inline-flex items-center gap-2 text-sm font-medium text-primary-700 underline dark:text-primary-300">
          <BookOpen className="h-4 w-4" />
          {t('read_user_guide')}
        </Link>
      </section>
    </div>
  );
}
