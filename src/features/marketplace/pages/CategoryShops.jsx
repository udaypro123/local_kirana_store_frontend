import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import { useAuth } from '@/shared/contexts/AuthContext';
import api from '@/shared/api/axios';
import getMediaUrl from '@/shared/utils/mediaUrl';
import toast from 'react-hot-toast';
import {
  ArrowLeft, MapPin, Phone, Clock, Package,
  Loader2, Store, ClipboardList, Plus, Trash2, Send, X
} from 'lucide-react';

export default function CategoryShops() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const [category, setCategory] = useState(null);
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [distanceKm, setDistanceKm] = useState(5);

  // Requirement modal
  const [reqShop, setReqShop] = useState(null);
  const [items, setItems] = useState([{ name: '', quantity: 1, notes: '' }]);
  const [userNote, setUserNote] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchShops = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/appointments/shops/${slug}`, { params: { distanceKm } });
        if (active) {
          setCategory(res.data.data.category);
          setShops(res.data.data.shops || []);
        }
      } catch {
        if (active) toast.error(translateText("Failed to load shops"));
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchShops();
    return () => {
      active = false;
    };
  }, [slug, distanceKm]);

  const openReqModal = (shop) => {
    setReqShop(shop);
    setItems([{ name: '', quantity: 1, notes: '' }]);
    setUserNote('');
  };

  const addItem = () => setItems(prev => [...prev, { name: '', quantity: 1, notes: '' }]);

  const removeItem = (i) => setItems(prev => prev.filter((_, idx) => idx !== i));

  const updateItem = (i, field, value) => {
    setItems(prev => prev.map((item, idx) => idx === i ? { ...item, [field]: value } : item));
  };

  const sendRequirement = async () => {
    const validItems = items.filter(i => i.name.trim());
    if (validItems.length === 0) {
      toast.error(language === 'hi' ? 'कम से कम एक आइटम जोड़ें' : translateText("Add at least one item"));
      return;
    }
    setSending(true);
    try {
      await api.post('/requirements', {
        shopId: reqShop._id,
        items: validItems.map(i => ({ name: i.name.trim(), quantity: Number(i.quantity) || 1, notes: i.notes.trim() || undefined })),
        userNote: userNote.trim() || undefined
      });
      toast.success(language === 'hi' ? 'आपकी लिस्ट भेज दी गई!' : translateText("Requirement sent to shop!"));
      setReqShop(null);
    } catch (err) {
      toast.error(err.response?.data?.message || translateText("Failed to send"));
    } finally {
      setSending(false);
    }
  };

  if (loading) return <LoadingIndicator variant="page" size="large" className="h-64" />;

  const isCustomer = user?.role === 'customer';

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/explore')}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold">
            {language === 'hi' && category?.nameHi ? category.nameHi : category?.name}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {shops.length} {language === 'hi' ? 'दुकानें मिलीं' : translateText("shops found")}
          </p>
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm text-gray-600 dark:text-gray-300">{t('search_radius')}</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('search_radius')}>
          {[1, 2, 3, 4, 5, 10].map((distance) => (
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
              {distance} km
            </button>
          ))}
        </div>
      </div>

      {shops.length === 0 ? (
        <div className="card text-center py-12">
          <Store className="h-12 w-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
          <p className="text-gray-500 dark:text-gray-400">
            {t('no_shops_within_radius').replace('{{distance}}', String(distanceKm))}
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {shops.map((shop) => (
            <div key={shop._id} className="card hover:shadow-lg transition-shadow">
              <div className="flex items-start gap-3 mb-3">
                {shop.logo ? (
                  <img
                    src={getMediaUrl(shop.logo)}
                    alt={shop.name}
                    className="w-14 h-14 rounded-xl object-cover border border-gray-200 dark:border-gray-700"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                    <Store className="h-7 w-7 text-primary-600" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-lg">{shop.name}</h3>
                  {shop.address?.city && (
                    <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
                      {[shop.address.street, shop.address.city, shop.address.state].filter(Boolean).join(', ')}
                    </p>
                  )}
                </div>
              </div>

              {shop.phone && (
                <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1.5 mb-2">
                  <Phone className="h-3.5 w-3.5" />
                  <a href={`tel:${shop.phone}`} className="hover:text-primary-600">{shop.phone}</a>
                </p>
              )}

              {shop.timing && (
                <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1.5 mb-2">
                  <Clock className="h-3.5 w-3.5" />
                  {shop.timing.openTime} - {shop.timing.closeTime}
                  {shop.timing.offDays?.length > 0 && (
                    <span className="text-xs text-red-500 ml-1">{translateText("(Off:")}{shop.timing.offDays.join(', ')})
                    </span>
                  )}
                </p>
              )}

              {shop.productCount > 0 && (
                <p className="text-sm text-green-600 dark:text-green-400 flex items-center gap-1.5 mb-2">
                  <Package className="h-3.5 w-3.5" />
                  {shop.productCount} {language === 'hi' ? 'प्रोडक्ट उपलब्ध' : translateText("products available")}
                </p>
              )}

              {shop.services?.length > 0 && (
                <div className="mb-3">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">{t('services')}:</p>
                  <div className="flex flex-wrap gap-1">
                    {shop.services.filter(s => s.isActive).slice(0, 4).map((service, i) => (
                      <span key={i} className="text-xs bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-full">
                        {service.name} {service.price > 0 && `- ₹${service.price}`}
                      </span>
                    ))}
                    {shop.services.filter(s => s.isActive).length > 4 && (
                      <span className="text-xs text-gray-400">+{shop.services.filter(s => s.isActive).length - 4}{" "}{translateText("more")}</span>
                    )}
                  </div>
                </div>
              )}

              <div className="flex gap-2 mt-auto">
                {isCustomer && (
                  <button
                    onClick={() => openReqModal(shop)}
                    className="btn-primary flex-1 flex items-center justify-center gap-1.5 text-sm"
                  >
                    <ClipboardList className="h-4 w-4" />
                    {language === 'hi' ? 'लिस्ट भेजें' : translateText("Send List")}
                  </button>
                )}
                <button
                  onClick={() => navigate(`/explore/${slug}/shop/${shop._id}`)}
                  className="btn-secondary flex-1 text-sm"
                >
                  {t('shop_details')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Requirement Modal */}
      {reqShop && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setReqShop(null)}>
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <div>
                <h2 className="text-lg font-bold">{language === 'hi' ? 'अपनी लिस्ट भेजें' : translateText("Send Your List")}</h2>
                <p className="text-xs text-gray-500">{reqShop.name}</p>
              </div>
              <button onClick={() => setReqShop(null)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              {items.map((item, i) => (
                <div key={i} className="flex gap-2 items-start">
                  <div className="flex-1 space-y-1">
                    <input
                      type="text"
                      placeholder={language === 'hi' ? `आइटम ${i + 1} का नाम` : `Item ${i + 1} name`}
                      value={item.name}
                      onChange={(e) => updateItem(i, 'name', e.target.value)}
                      className="input-field text-sm w-full"
                    />
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min="1"
                        placeholder={language === 'hi' ? 'मात्रा' : translateText("Qty")}
                        value={item.quantity}
                        onChange={(e) => updateItem(i, 'quantity', e.target.value)}
                        className="input-field text-sm w-20"
                      />
                      <input
                        type="text"
                        placeholder={language === 'hi' ? 'नोट (वैकल्पिक)' : translateText("Note (optional)")}
                        value={item.notes}
                        onChange={(e) => updateItem(i, 'notes', e.target.value)}
                        className="input-field text-sm flex-1"
                      />
                    </div>
                  </div>
                  {items.length > 1 && (
                    <button onClick={() => removeItem(i)} className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg mt-1">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}

              <button onClick={addItem} className="text-sm text-primary-600 flex items-center gap-1 hover:underline">
                <Plus className="h-4 w-4" /> {language === 'hi' ? 'और आइटम जोड़ें' : translateText("Add more items")}
              </button>

              <textarea
                placeholder={language === 'hi' ? 'दुकानदार के लिए कोई संदेश (वैकल्पिक)' : translateText("Any message for the shop (optional)")}
                value={userNote}
                onChange={(e) => setUserNote(e.target.value)}
                rows={2}
                className="input-field text-sm w-full"
              />
            </div>

            <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex gap-2">
              <button onClick={() => setReqShop(null)} className="btn-secondary flex-1">{t('cancel')}</button>
              <button
                onClick={sendRequirement}
                disabled={sending}
                className="btn-primary flex-1 flex items-center justify-center gap-1.5"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {language === 'hi' ? 'भेजें' : translateText("Send")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
