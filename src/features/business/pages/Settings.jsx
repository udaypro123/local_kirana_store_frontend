import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import { useAuth } from '@/shared/contexts/AuthContext';
import ThemeSwitcher from '@/shared/components/ThemeSwitcher';
import api from '@/shared/api/axios';
import toast from 'react-hot-toast';
import { Settings as SettingsIcon, Globe, Store, Shield, Save, UserRound, MapPin } from 'lucide-react';

const hasMatchingLocation = (profile, savedProfile) => {
  const profileCoordinates = profile?.location?.coordinates;
  const savedCoordinates = savedProfile?.location?.coordinates;

  return profileCoordinates?.length === 2 &&
    savedCoordinates?.length === 2 &&
    savedCoordinates.every((coordinate, index) => Number(coordinate) === Number(profileCoordinates[index]));
};

export default function Settings() {
  const { t, lang, setLanguage } = useLanguage();
  const { user, loadUser } = useAuth();
  const isCustomer = user?.role === 'customer';
  const isAdmin = user?.role === 'admin';
  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingLocation, setSavingLocation] = useState(false);
  const [savingManualLocation, setSavingManualLocation] = useState(false);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [customerAddress, setCustomerAddress] = useState({
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    pincode: user?.address?.pincode || ''
  });

  const [shopForm, setShopForm] = useState({
    name: '', phone: '', gstNumber: '', panNumber: '', upiId: '',
    address: { street: '', city: '', state: '', pincode: '' },
    timing: { openTime: '09:00', closeTime: '21:00' }
  });

  const [settingsForm, setSettingsForm] = useState({
    defaultTax: 0, currency: 'INR', invoicePrefix: 'INV', lowStockThreshold: 10
  });

  useEffect(() => {
    if (isCustomer || isAdmin) {
      setLoading(false);
      return;
    }

    fetchShop();
  }, [isCustomer, isAdmin]);

  useEffect(() => {
    if (!isCustomer && shop?.location?.coordinates?.length === 2) {
      fetchCategories();
    }
  }, [isCustomer, shop?.location?.coordinates?.length]);

  useEffect(() => {
    if (!isCustomer) return;
    setCustomerAddress({
      street: user?.address?.street || '',
      city: user?.address?.city || '',
      state: user?.address?.state || '',
      pincode: user?.address?.pincode || ''
    });
  }, [isCustomer, user?.address]);

  useEffect(() => {
    if (isCustomer) loadUser();
  }, [isCustomer]);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/business-categories');
      setCategories(res.data.data || []);
    } catch (err) { /* ignore */ }
  };

  const fetchShop = async () => {
    try {
      const res = await api.get('/shop');
      const data = res.data.data;
      setShop(data);
      setSelectedCategory(data.businessCategory?._id || data.businessCategory || '');
      setShopForm({
        name: data.name || '',
        phone: data.phone || '',
        gstNumber: data.gstNumber || '',
        panNumber: data.panNumber || '',
        upiId: data.upiId || '',
        address: data.address || { street: '', city: '', state: '', pincode: '' },
        timing: data.timing || { openTime: '09:00', closeTime: '21:00' }
      });
      setSettingsForm({
        defaultTax: data.settings?.defaultTax || 0,
        currency: data.settings?.currency || 'INR',
        invoicePrefix: data.settings?.invoicePrefix || 'INV',
        lowStockThreshold: data.settings?.lowStockThreshold || 10
      });
    } catch (err) { /* ignore */ }
    finally { setLoading(false); }
  };

  const handleSaveShop = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...shopForm };
      if (selectedCategory) payload.businessCategory = selectedCategory;
      await api.put('/shop', payload);
      toast.success(translateText("Shop updated / दुकान अपडेट हुई"));
    } catch (err) { toast.error(translateText("Failed")); }
    finally { setSaving(false); }
  };

  const handleSaveSettings = async () => {
    try {
      await api.put('/shop/settings', settingsForm);
      toast.success(translateText("Settings saved"));
    } catch (err) { toast.error(translateText("Failed")); }
  };

  const requestMobileLocationPermission = () => {
    if (!window.ReactNativeWebView) return Promise.resolve(true);

    return new Promise((resolve, reject) => {
      const handlePermissionResult = (event) => {
        window.removeEventListener('kirana-location-permission-result', handlePermissionResult);
        resolve(Boolean(event.detail?.granted));
      };

      window.addEventListener('kirana-location-permission-result', handlePermissionResult, { once: true });
      try {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'REQUEST_LOCATION_PERMISSION' }));
      } catch (error) {
        window.removeEventListener('kirana-location-permission-result', handlePermissionResult);
        reject(error);
      }
    });
  };

  const handleSaveLocation = async () => {
    if (!navigator.geolocation) {
      toast.error(t('location_unavailable'));
      return;
    }

    setSavingLocation(true);
    try {
      const permissionGranted = await requestMobileLocationPermission();
      if (!permissionGranted) {
        toast.error(t('location_permission_required'));
        setSavingLocation(false);
        return;
      }
    } catch (error) {
      toast.error(t('location_unavailable'));
      setSavingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        let locationSaved = false;
        try {
          const response = await api.post(isCustomer ? '/auth/location' : '/shop/location', {
            latitude: coords.latitude,
            longitude: coords.longitude
          });
          if (isCustomer) {
            locationSaved = response.data.data?.location?.coordinates?.length === 2;
            if (!locationSaved) {
              toast.error(t('location_save_failed'));
              return;
            }
            const refreshedUser = await loadUser({ throwOnError: true });
            if (!hasMatchingLocation(refreshedUser, response.data.data)) {
              toast.error(t('location_refresh_failed'));
              return;
            }
            window.dispatchEvent(new Event('location-saved'));
            if (response.data.addressLookupFailed) {
              toast.error(t('location_saved_address_failed'));
            } else {
              toast.success(t('location_updated'));
            }
          } else {
            const updatedShop = response.data.data;
            setShop(updatedShop);
            localStorage.setItem(`kirana-location-saved:shop:${user?._id || user?.id}`, '1');
            setShopForm(current => ({
              ...current,
              address: { ...current.address, ...updatedShop.address }
            }));
            window.dispatchEvent(new Event('location-saved'));
            if (response.data.addressLookupFailed) {
              toast.error(t('location_saved_address_failed'));
            } else {
              toast.success(t('shop_location_updated'));
            }
          }
        } catch (error) {
          toast.error(locationSaved
            ? t('location_refresh_failed')
            : error.response?.data?.message || t('location_save_failed'));
        } finally {
          setSavingLocation(false);
        }
      },
      (error) => {
        toast.error(error.code === 1 ? t('location_permission_required') : t('location_unavailable'));
        setSavingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const handleSaveManualLocation = async (event) => {
    event.preventDefault();
    setSavingManualLocation(true);
    let locationSaved = false;
    try {
      const response = await api.post('/auth/location/address', customerAddress);
      locationSaved = response.data.data?.location?.coordinates?.length === 2;
      if (!locationSaved) {
        toast.error(t('location_save_failed'));
        return;
      }
      const refreshedUser = await loadUser({ throwOnError: true });
      if (!hasMatchingLocation(refreshedUser, response.data.data)) {
        toast.error(t('location_refresh_failed'));
        return;
      }
      window.dispatchEvent(new Event('location-saved'));
      if (response.data.approximateLocation) {
        toast(t('manual_location_approximate'), { icon: '⚠️' });
      } else {
        toast.success(t('manual_location_updated'));
      }
    } catch (error) {
      toast.error(locationSaved
        ? t('location_refresh_failed')
        : error.response?.data?.code === 'LOCATION_ADDRESS_NOT_FOUND'
          ? t('manual_location_not_found')
          : t('location_save_failed'));
    } finally {
      setSavingManualLocation(false);
    }
  };

  const customerLocationSaved = user?.location?.coordinates?.length === 2;
  const shopLocationSaved = shop?.location?.coordinates?.length === 2;
  const locationPanel = (
    <div className="space-y-3 rounded-lg bg-gray-50 p-3 dark:bg-gray-800/70">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium">{t(isCustomer ? 'nearby_shop_location' : 'shop_location')}</p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {(isCustomer ? customerLocationSaved : shopLocationSaved) ? t('location_saved') : t('location_not_available')}
          </p>
          {!isCustomer && (
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {t('location_geocoding_notice')}{' '}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                {t('openstreetmap_attribution')}
              </a>
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleSaveLocation}
          disabled={savingLocation}
          className="btn-primary inline-flex shrink-0 items-center justify-center gap-2"
        >
          <MapPin className="h-4 w-4" />
          {savingLocation
            ? t('loading')
            : (isCustomer ? customerLocationSaved : shopLocationSaved)
              ? t('update_location')
              : t('add_location')}
        </button>
      </div>
      {isCustomer && (
        <form onSubmit={handleSaveManualLocation} className="space-y-3 border-t border-gray-200 pt-3 dark:border-gray-700">
          <div>
            <h3 className="text-sm font-semibold">{t('manual_location_title')}</h3>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{t('manual_location_description')}</p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {t('manual_location_geocoding_notice')}{' '}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                {t('openstreetmap_attribution')}
              </a>
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="customer-location-street" className="mb-1 block text-sm font-medium">{t('street')}</label>
              <input
                id="customer-location-street"
                type="text"
                className="input-field"
                value={customerAddress.street}
                onChange={(event) => setCustomerAddress({ ...customerAddress, street: event.target.value })}
              />
            </div>
            <div>
              <label htmlFor="customer-location-city" className="mb-1 block text-sm font-medium">{t('city')}</label>
              <input
                id="customer-location-city"
                type="text"
                className="input-field"
                required
                value={customerAddress.city}
                onChange={(event) => setCustomerAddress({ ...customerAddress, city: event.target.value })}
              />
            </div>
            <div>
              <label htmlFor="customer-location-state" className="mb-1 block text-sm font-medium">{t('state')}</label>
              <input
                id="customer-location-state"
                type="text"
                className="input-field"
                value={customerAddress.state}
                onChange={(event) => setCustomerAddress({ ...customerAddress, state: event.target.value })}
              />
            </div>
            <div>
              <label htmlFor="customer-location-pincode" className="mb-1 block text-sm font-medium">{t('pincode')}</label>
              <input
                id="customer-location-pincode"
                type="text"
                inputMode="numeric"
                maxLength={6}
                className="input-field"
                value={customerAddress.pincode}
                onChange={(event) => setCustomerAddress({
                  ...customerAddress,
                  pincode: event.target.value.replace(/\D/g, '')
                })}
              />
            </div>
          </div>
          <button type="submit" disabled={savingManualLocation} className="btn-secondary inline-flex items-center gap-2">
            {savingManualLocation ? t('loading') : t('save_manual_location')}
          </button>
        </form>
      )}
    </div>
  );

  if (loading) return <LoadingIndicator variant="page" size="large" className="h-64" />;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <h1 className="text-2xl font-bold flex items-center gap-2 lg:col-span-2">
        <SettingsIcon className="h-6 w-6" /> {t('settings')}
      </h1>

      {/* Appearance */}
      <div className="card space-y-4">
        <h2 className="font-semibold text-lg">{translateText("Appearance")}</h2>

        <ThemeSwitcher embedded />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5" />
            <span>{t('language')}</span>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setLanguage('hi')}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium ${lang === 'hi' ? 'bg-primary-600 text-white' : 'bg-gray-100 dark:bg-gray-700'}`}>
              {t('hindi')}
            </button>
            <button onClick={() => setLanguage('en')}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium ${lang === 'en' ? 'bg-primary-600 text-white' : 'bg-gray-100 dark:bg-gray-700'}`}>
              {t('english')}
            </button>
          </div>
        </div>
      </div>

      {isCustomer ? (
        <section className="card space-y-4">
          <h2 className="font-semibold text-lg flex items-center gap-2">
            <UserRound className="h-5 w-5" />{t('customer_profile')}
          </h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/70">
              <dt className="text-xs text-gray-500 dark:text-gray-400">{t('name')}</dt>
              <dd className="mt-1 text-sm font-medium">{user?.name || '—'}</dd>
            </div>
            <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/70">
              <dt className="text-xs text-gray-500 dark:text-gray-400">{t('phone')}</dt>
              <dd className="mt-1 text-sm font-medium">{user?.phone || '—'}</dd>
            </div>
            <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/70">
              <dt className="text-xs text-gray-500 dark:text-gray-400">{t('account_type')}</dt>
              <dd className="mt-1 text-sm font-medium">{t('customer')}</dd>
            </div>
          </dl>
          {locationPanel}
        </section>
      ) : isAdmin ? null : (
      <>
      {/* Shop Profile */}
      <form onSubmit={handleSaveShop} className="card space-y-4">
        <h2 className="font-semibold text-lg flex items-center gap-2">
          <Store className="h-5 w-5" />{translateText("Shop Profile")}</h2>

        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="text-sm font-medium">{t('shop_name')}</label>
            <input type="text" className="input-field" value={shopForm.name}
              onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })} />
          </div>
          <div>
            <label className="text-sm font-medium">{t('phone')}</label>
            <input type="tel" className="input-field" maxLength={10} value={shopForm.phone}
              onChange={(e) => setShopForm({ ...shopForm, phone: e.target.value.replace(/\D/g, '') })} />
          </div>
          <div>
            <label className="text-sm font-medium">{t('gst_number')}</label>
            <input type="text" className="input-field" value={shopForm.gstNumber}
              onChange={(e) => setShopForm({ ...shopForm, gstNumber: e.target.value.toUpperCase() })} />
          </div>
          <div>
            <label className="text-sm font-medium">{translateText("PAN Number")}</label>
            <input type="text" className="input-field" value={shopForm.panNumber}
              onChange={(e) => setShopForm({ ...shopForm, panNumber: e.target.value.toUpperCase() })} />
          </div>
          <div>
            <label className="text-sm font-medium">{translateText("UPI ID")}</label>
            <input type="text" className="input-field" placeholder={translateText("shop@upi")} value={shopForm.upiId}
              onChange={(e) => setShopForm({ ...shopForm, upiId: e.target.value })} />
          </div>
          <div className="col-span-2">
            <label className="text-sm font-medium">{t('address')}</label>
            <input type="text" className="input-field mb-2" placeholder={translateText("Street")}
              value={shopForm.address.street}
              onChange={(e) => setShopForm({ ...shopForm, address: { ...shopForm.address, street: e.target.value } })} />
            <div className="grid grid-cols-3 gap-2">
              <input type="text" className="input-field" placeholder={translateText("City")}
                value={shopForm.address.city}
                onChange={(e) => setShopForm({ ...shopForm, address: { ...shopForm.address, city: e.target.value } })} />
              <input type="text" className="input-field" placeholder={translateText("State")}
                value={shopForm.address.state}
                onChange={(e) => setShopForm({ ...shopForm, address: { ...shopForm.address, state: e.target.value } })} />
              <input type="text" className="input-field" placeholder={translateText("Pincode")} maxLength={6}
                value={shopForm.address.pincode}
                onChange={(e) => setShopForm({ ...shopForm, address: { ...shopForm.address, pincode: e.target.value.replace(/\D/g, '') } })} />
            </div>
          </div>
          <div className="col-span-2">{locationPanel}</div>
          <div>
            <label className="text-sm font-medium">{translateText("Open Time")}</label>
            <input type="time" className="input-field" value={shopForm.timing.openTime}
              onChange={(e) => setShopForm({ ...shopForm, timing: { ...shopForm.timing, openTime: e.target.value } })} />
          </div>
          <div>
            <label className="text-sm font-medium">{translateText("Close Time")}</label>
            <input type="time" className="input-field" value={shopForm.timing.closeTime}
              onChange={(e) => setShopForm({ ...shopForm, timing: { ...shopForm.timing, closeTime: e.target.value } })} />
          </div>

          {/* Business Category */}
          <div className="col-span-2">
            <label className="text-sm font-medium">{translateText("Business Category")}</label>
            <select className="input-field" value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}>
              <option value="">{translateText("-- Select Category --")}</option>
              {categories.map(cat => (
                <option key={cat._id} value={cat._id}>{cat.name}</option>
              ))}
            </select>
          </div>

        </div>

        <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
          <Save className="h-4 w-4" /> {saving ? t('loading') : t('save')}
        </button>
      </form>

      {/* Business Settings */}
      <div className="card space-y-4">
        <h2 className="font-semibold text-lg flex items-center gap-2">
          <Shield className="h-5 w-5" />{translateText("Business Settings")}</h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium">{t('tax_default')} %</label>
            <input type="number" className="input-field" min="0" max="100"
              value={settingsForm.defaultTax}
              onChange={(e) => setSettingsForm({ ...settingsForm, defaultTax: Number(e.target.value) })} />
          </div>
          <div>
            <label className="text-sm font-medium">{t('currency')}</label>
            <select className="input-field" value={settingsForm.currency}
              onChange={(e) => setSettingsForm({ ...settingsForm, currency: e.target.value })}>
              <option value="INR">{translateText("INR (₹)")}</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">{translateText("Invoice Prefix")}</label>
            <input type="text" className="input-field" maxLength={5}
              value={settingsForm.invoicePrefix}
              onChange={(e) => setSettingsForm({ ...settingsForm, invoicePrefix: e.target.value.toUpperCase() })} />
          </div>
          <div>
            <label className="text-sm font-medium">{t('min_stock')}{" "}{translateText("Threshold")}</label>
            <input type="number" className="input-field" min="0"
              value={settingsForm.lowStockThreshold}
              onChange={(e) => setSettingsForm({ ...settingsForm, lowStockThreshold: Number(e.target.value) })} />
          </div>
        </div>
        <button onClick={handleSaveSettings} className="btn-primary flex items-center gap-2">
          <Save className="h-4 w-4" /> {t('save')}
        </button>
      </div>
      </>
      )}

      <div className="card space-y-3">
        <h2 className="font-semibold text-lg">{t('account_management_heading')}</h2>
        <p className="text-sm text-gray-600 dark:text-gray-300">{t('account_management_description')}</p>
        <Link to="/delete-account" className="btn-secondary inline-flex w-fit items-center">
          {t('account_delete_link')}
        </Link>
      </div>
    </div>
  );
}
