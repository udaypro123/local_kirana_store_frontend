import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import api from '@/shared/api/axios';
import getMediaUrl from '@/shared/utils/mediaUrl';
import toast from 'react-hot-toast';
import { ArrowRight, MapPin, Package, Search, Store } from 'lucide-react';

const distanceOptions = [1, 2, 3, 4, 5, 10, 'all'];

export default function Explore() {
  const { language, t } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [shops, setShops] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [distanceKm, setDistanceKm] = useState(5);
  const hasLocation = user?.location?.coordinates?.length === 2;

  useEffect(() => {
    let active = true;
    if (user?.role === 'customer' && !hasLocation) {
      setShops([]);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    const fetchShops = async () => {
      setLoading(true);
      try {
        const response = await api.get('/appointments/shops', { params: { distanceKm } });
        if (active) setShops(response.data.data || []);
      } catch {
        if (active) toast.error(language === 'hi' ? 'दुकानें लोड नहीं हो सकीं' : translateText("Failed to load shops"));
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchShops();
    return () => {
      active = false;
    };
  }, [distanceKm, language, hasLocation, user?.role]);

  const filteredShops = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();
    if (!query) return shops;

    return shops.filter((shop) => [
      shop.name,
      shop.owner?.name,
      shop.businessCategory?.name,
      shop.businessCategory?.nameHi,
      shop.address?.city
    ].some((value) => value?.toLocaleLowerCase().includes(query)));
  }, [searchQuery, shops]);

  const openShop = (shop) => {
    const categorySlug = shop.businessCategory?.slug || 'all';
    navigate(`/explore/${categorySlug}/shop/${shop._id}`);
  };

  if (loading) return <LoadingIndicator variant="page" size="large" className="h-64" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="mb-2 inline-flex items-center rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700 dark:border-teal-800 dark:bg-teal-950/30 dark:text-teal-300">
            {t('customer_portal')}
          </span>
          <h1 className="text-2xl font-bold">
            {language === 'hi' ? 'दुकानें खोजें' : translateText("Explore Shops")}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {language === 'hi'
              ? 'दुकानदार चुनें और उनके उपलब्ध प्रोडक्ट देखें'
              : translateText("Choose a shop owner to browse their available products")}
          </p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:max-w-xl sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={language === 'hi' ? 'दुकान या दुकानदार खोजें' : translateText("Search shops or owners")}
              className="input-field w-full pl-10"
            />
          </div>
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm text-gray-600 dark:text-gray-300">{t('search_radius')}</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('search_radius')}>
          {distanceOptions.map((distance) => (
            <button
              key={distance}
              type="button"
              onClick={() => setDistanceKm(distance)}
              aria-pressed={distanceKm === distance}
              className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                distanceKm === distance
                  ? 'border-primary-600 bg-primary-600 text-white'
                  : 'border-[color:var(--panel-border-light)] bg-white/70 text-gray-700 hover:bg-primary-50 dark:border-[color:var(--panel-border-dark)] dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              {distance === 'all' ? t('all') : `${distance} km`}
            </button>
          ))}
        </div>
      </div>

      {filteredShops.length === 0 ? (
        <div className="card py-12 text-center">
          <Store className="mx-auto mb-3 h-12 w-12 text-gray-300 dark:text-gray-600" />
          <p className="text-gray-500 dark:text-gray-400">
            {shops.length === 0
            ? distanceKm === 'all'
              ? t('no_shops_available')
              : t('no_shops_within_radius').replace('{{distance}}', String(distanceKm))
              : (language === 'hi' ? 'कोई दुकान नहीं मिली' : 'No shops match your search')}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredShops.map((shop) => (
            <button
              key={shop._id}
              type="button"
              onClick={() => openShop(shop)}
              className="card group flex w-full flex-col p-4 text-left transition-transform hover:-translate-y-0.5"
            >
              <div className="flex w-full items-start gap-3">
                {shop.logo ? (
                  <img
                    src={getMediaUrl(shop.logo)}
                    alt=""
                    className="h-14 w-14 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary-100 dark:bg-primary-900/30">
                    <Store className="h-7 w-7 text-primary-600" />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-lg font-semibold">{shop.name}</span>
                  <span className="mt-0.5 block truncate text-sm text-gray-500 dark:text-gray-400">
                    {shop.owner?.name}
                  </span>
                  {shop.businessCategory && (
                    <span className="mt-1 block truncate text-xs text-primary-600 dark:text-primary-400">
                      {language === 'hi' && shop.businessCategory.nameHi
                        ? shop.businessCategory.nameHi
                        : shop.businessCategory.name}
                    </span>
                  )}
                </span>
              </div>

              {shop.address?.city && (
                <span className="mt-4 flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
                  <MapPin className="h-4 w-4 shrink-0" />
                  {[shop.address.city, shop.address.state].filter(Boolean).join(', ')}
                </span>
              )}

              <span className="mt-4 flex w-full items-center justify-between border-t border-gray-100 pt-3 text-sm dark:border-gray-800">
                <span className="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
                  <Package className="h-4 w-4" />
                  {shop.productCount || 0} {language === 'hi' ? 'प्रोडक्ट' : translateText("products")}
                </span>
                <span className="flex items-center gap-1 font-medium text-primary-600 dark:text-primary-400">
                  {language === 'hi' ? 'प्रोडक्ट देखें' : translateText("View products")}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
