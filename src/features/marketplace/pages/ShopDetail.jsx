import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import { useAuth } from '@/shared/contexts/AuthContext';
import api from '@/shared/api/axios';
import getMediaUrl from '@/shared/utils/mediaUrl';
import toast from 'react-hot-toast';
import {
  ArrowLeft, Store, MapPin, Phone, Clock, Loader2,
  Plus, Minus, Trash2, Send, X, Search,
  ShoppingCart, Package, ImageOff
} from 'lucide-react';

export default function ShopDetail() {
  const { shopId, slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);

  // Products
  const [products, setProducts] = useState([]);
  const [prodLoading, setProdLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Cart / selected items
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);

  const [userNote, setUserNote] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetchShop();
    fetchProducts();
    api.post('/market/shop/select', { shopId })
      .catch(() => undefined);
  }, [shopId]);

  const fetchShop = async () => {
    try {
      const res = await api.get(`/appointments/shop/${shopId}`);
      setShop(res.data.data);
    } catch {
      toast.error(translateText("Failed to load shop"));
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    setProdLoading(true);
    try {
      const res = await api.get(`/appointments/shop/${shopId}/products`);
      setProducts(res.data.data || []);
    } catch {
      // Shop may not have products
      setProducts([]);
    } finally {
      setProdLoading(false);
    }
  };

  // Cart functions
  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(c => c._id === product._id);
      if (existing) {
        return prev.map(c => c._id === product._id ? { ...c, quantity: c.quantity + 1 } : c);
      }
      return [...prev, { _id: product._id, name: product.name, nameHi: product.nameHi, sellingPrice: product.sellingPrice, unit: product.unit, quantity: 1 }];
    });
    toast.success(language === 'hi' ? 'लिस्ट में जोड़ा गया' : translateText("Added to list"), { duration: 1000 });
  };

  const updateCartQty = (id, delta) => {
    setCart(prev => prev.map(c => {
      if (c._id === id) {
        const newQty = c.quantity + delta;
        return newQty > 0 ? { ...c, quantity: newQty } : c;
      }
      return c;
    }));
  };

  const removeFromCart = (id) => {
    setCart(prev => prev.filter(c => c._id !== id));
  };

  const cartTotal = cart.reduce((sum, c) => sum + c.sellingPrice * c.quantity, 0);

  // Send requirement
  const sendRequirement = async () => {
    const items = cart.map(c => ({
      name: language === 'hi' && c.nameHi ? c.nameHi : c.name,
      quantity: c.quantity,
      notes: `₹${c.sellingPrice}/${c.unit || 'piece'}`
    }));

    if (items.length === 0) {
      toast.error(language === 'hi' ? 'कम से कम एक आइटम जोड़ें' : translateText("Add at least one item"));
      return;
    }

    setSending(true);
    try {
      await api.post('/requirements', {
        shopId: shop._id,
        items,
        userNote: userNote.trim() || undefined
      });
      toast.success(language === 'hi' ? 'आपकी लिस्ट भेज दी गई!' : translateText("Requirement sent to shop!"));
      setCart([]);
      setUserNote('');
      setShowCart(false);
    } catch (err) {
      toast.error(err.response?.data?.message || translateText("Failed to send"));
    } finally {
      setSending(false);
    }
  };

  // Filter products by search
  const filtered = products.filter(p => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return p.name?.toLowerCase().includes(q)
      || p.nameHi?.toLowerCase().includes(q)
      || p.subProductNames?.some((name) => name.toLowerCase().includes(q))
      || p.category?.name?.toLowerCase().includes(q);
  });

  if (loading) return <LoadingIndicator variant="page" size="large" className="h-64" />;

  if (!shop) {
    return <div className="text-center py-12 text-gray-500">{translateText("Shop not found")}</div>;
  }

  const isCustomer = user?.role === 'customer';

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-24">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(slug === 'all' ? '/explore' : `/explore/${slug}`)}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-2xl font-bold">{t('shop_details')}</h1>
      </div>

      {/* Shop info card */}
      <div className="card">
        <div className="flex items-center gap-4 mb-4">
          {shop.logo ? (
            <img src={getMediaUrl(shop.logo)} alt={shop.name}
              className="w-16 h-16 rounded-xl object-cover border" />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
              <Store className="h-8 w-8 text-primary-600" />
            </div>
          )}
          <div>
            <h2 className="text-xl font-bold">{shop.name}</h2>
            {shop.address?.city && (
              <p className="text-sm text-gray-500 flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {[shop.address.street, shop.address.city, shop.address.state].filter(Boolean).join(', ')}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
          {shop.phone && (
            <div className="flex items-center gap-1.5">
              <Phone className="h-4 w-4" />
              <a href={`tel:${shop.phone}`} className="hover:text-primary-600">{shop.phone}</a>
            </div>
          )}
          {shop.timing && (
            <div className="flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              <span>{shop.timing.openTime || '09:00'} - {shop.timing.closeTime || '21:00'}</span>
              {shop.timing.offDays?.length > 0 && (
                <span className="text-xs text-red-500">{translateText("(Off:")}{" "}{shop.timing.offDays.join(', ')})</span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Products Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-lg flex items-center gap-2">
            <Package className="h-5 w-5 text-primary-600" />
            {language === 'hi' ? 'प्रोडक्ट्स' : translateText("Products")}
            {products.length > 0 && (
              <span className="text-sm font-normal text-gray-500">({products.length})</span>
            )}
          </h3>
        </div>

        {/* Search bar */}
        {products.length > 0 && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder={language === 'hi' ? 'प्रोडक्ट खोजें...' : translateText("Search products...")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-10 text-sm w-full"
            />
          </div>
        )}

        {prodLoading ? (
          <LoadingIndicator size="small" className="py-6" />
        ) : filtered.length === 0 ? (
          <div className="card text-center py-8">
            <Package className="h-10 w-10 mx-auto text-gray-300 dark:text-gray-600 mb-2" />
            <p className="text-gray-500 dark:text-gray-400">
              {products.length === 0
                ? (language === 'hi' ? 'इस दुकान में अभी कोई प्रोडक्ट नहीं है' : 'No products available in this shop yet')
                : (language === 'hi' ? 'कोई प्रोडक्ट नहीं मिला' : 'No products found')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {filtered.map((product) => {
              const inCart = cart.find(c => c._id === product._id);
              return (
                <article key={product._id} className="card p-3 flex flex-col">
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${product._id}?source=shop&shopId=${shopId}`, {
                      state: { product, from: `${location.pathname}${location.search}` }
                    })}
                    className="block w-full text-left"
                    aria-label={`${translateText("View details")}: ${product.name}`}
                  >
                    {product.images?.length > 0 ? (
                      <img
                        src={getMediaUrl(product.images[0])}
                        alt={product.name}
                        className="w-full h-24 object-contain rounded-lg mb-2 bg-gray-100 p-1 dark:bg-gray-800 sm:h-32"
                      />
                    ) : (
                      <div className="w-full h-24 rounded-lg mb-2 bg-gray-100 dark:bg-gray-800 flex items-center justify-center sm:h-32">
                        <ImageOff className="h-8 w-8 text-gray-300 dark:text-gray-600" />
                      </div>
                    )}
                    <span className="block font-medium text-sm leading-tight line-clamp-2">
                      {language === 'hi' && product.nameHi ? product.nameHi : product.name}
                    </span>
                    <span className="mt-1 block font-bold text-green-600">₹{product.sellingPrice}</span>
                  </button>

                  {/* Add to list button */}
                  {isCustomer && (
                    <div className="mt-2">
                      {inCart ? (
                        <div className="flex items-center justify-between bg-primary-50 dark:bg-primary-900/20 rounded-lg px-2 py-1">
                          <button onClick={() => updateCartQty(product._id, -1)} className="p-1 rounded hover:bg-primary-100 dark:hover:bg-primary-900/40">
                            <Minus className="h-4 w-4 text-primary-600" />
                          </button>
                          <span className="text-sm font-semibold text-primary-600">{inCart.quantity}</span>
                          <button onClick={() => updateCartQty(product._id, 1)} className="p-1 rounded hover:bg-primary-100 dark:hover:bg-primary-900/40">
                            <Plus className="h-4 w-4 text-primary-600" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => addToCart(product)}
                          className="w-full text-sm py-1.5 rounded-lg border-2 border-primary-500 text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 font-medium flex items-center justify-center gap-1"
                        >
                          <Plus className="h-4 w-4" />
                          {language === 'hi' ? 'जोड़ें' : translateText("Add")}
                        </button>
                      )}
                    </div>
                  )}

                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Cart Bar */}
      {isCustomer && cart.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 shadow-2xl px-4 py-3">
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
            <button
              onClick={() => setShowCart(true)}
              className="flex items-center gap-2 flex-1"
            >
              <div className="relative">
                <ShoppingCart className="h-6 w-6 text-primary-600" />
                <span className="absolute -top-2 -right-2 bg-primary-600 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                  {cart.reduce((s, c) => s + c.quantity, 0)}
                </span>
              </div>
              <div className="text-left">
                <p className="text-sm font-semibold">{cart.length} {language === 'hi' ? 'आइटम' : translateText("items")}</p>
                <p className="text-xs text-gray-500">₹{cartTotal.toFixed(0)} {language === 'hi' ? 'अनुमानित' : translateText("estimated")}</p>
              </div>
            </button>
            <button
              onClick={() => setShowCart(true)}
              className="btn-primary flex items-center gap-2 px-6"
            >
              <Send className="h-4 w-4" />
              {language === 'hi' ? 'लिस्ट भेजें' : translateText("Send List")}
            </button>
          </div>
        </div>
      )}

      {/* Cart Modal */}
      {showCart && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center" onClick={() => setShowCart(false)}>
          <div className="bg-white dark:bg-gray-900 rounded-t-2xl sm:rounded-2xl shadow-xl w-full sm:max-w-lg max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 sticky top-0 bg-white dark:bg-gray-900">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-primary-600" />
                {language === 'hi' ? 'आपकी लिस्ट' : translateText("Your List")}
              </h2>
              <button onClick={() => setShowCart(false)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              {/* Product items from cart */}
              {cart.map((item) => (
                <div key={item._id} className="flex items-center gap-3 p-3 rounded-lg border border-gray-100 dark:border-gray-800">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">
                      {language === 'hi' && item.nameHi ? item.nameHi : item.name}
                    </p>
                    <p className="text-xs text-gray-500">₹{item.sellingPrice} × {item.quantity} = ₹{item.sellingPrice * item.quantity}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => updateCartQty(item._id, -1)} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800">
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-6 text-center text-sm font-semibold">{item.quantity}</span>
                    <button onClick={() => updateCartQty(item._id, 1)} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800">
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <button onClick={() => removeFromCart(item._id)} className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}

              {/* Total */}
              <div className="flex justify-between items-center pt-2 border-t border-gray-200 dark:border-gray-700">
                <span className="font-semibold">{language === 'hi' ? 'अनुमानित कुल' : translateText("Estimated Total")}</span>
                <span className="font-bold text-lg text-green-600">₹{cartTotal.toFixed(0)}</span>
              </div>

              {/* Note */}
              <textarea
                placeholder={language === 'hi' ? 'दुकानदार के लिए कोई संदेश (वैकल्पिक)' : translateText("Message for shop (optional)")}
                value={userNote}
                onChange={(e) => setUserNote(e.target.value)}
                rows={2}
                className="input-field text-sm w-full"
              />
            </div>

            <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex gap-2 sticky bottom-0 bg-white dark:bg-gray-900">
              <button onClick={() => setShowCart(false)} className="btn-secondary flex-1">{t('cancel')}</button>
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
