import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '@/shared/api/axios';
import { useAuth } from '@/shared/contexts/AuthContext';
import ThemeSwitcher from '@/shared/components/ThemeSwitcher';
import {
  Boxes,
  ClipboardList,
  LogOut,
  Menu,
  Minus,
  Package,
  Plus,
  Search,
  ShoppingCart,
  Store,
  UserCircle,
  Users,
  X
} from 'lucide-react';
import { formatQuantity } from '@/shared/utils/unitUtils';
import getMediaUrl from '@/shared/utils/mediaUrl';
import { translateText, useLanguage } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import './CustomerDashboard.css';

const statusClassMap = {
  pending: 'badge-yellow',
  confirmed: 'badge-blue',
  completed: 'badge-green',
  cancelled: 'badge-red'
};

const customerTabs = [
  { key: 'market', label: 'Marketplace', icon: Store },
  { key: 'cart', label: 'Cart', icon: ShoppingCart },
  { key: 'orders', label: 'My Orders', icon: ClipboardList },
  { key: 'profile', label: 'Profile', icon: UserCircle }
];

const formatCurrency = (value) => `Rs ${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const formatDate = (value) => {
  if (!value) return 'Unknown time';
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const sortOrdersPendingFirst = (orders) => [...orders].sort((a, b) => (
  Number(b.status === 'pending') - Number(a.status === 'pending') ||
  new Date(b.createdAt) - new Date(a.createdAt)
));

export default function CustomerDashboard() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('market');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [suppliers, setSuppliers] = useState([]);
  const [selectedSuppliers, setSelectedSuppliers] = useState([]);
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [nearbyShops, setNearbyShops] = useState([]);
  const [requirements, setRequirements] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [cart, setCart] = useState({});
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      fetchSuppliers(),
      fetchMyOrders(),
      fetchNearbyShops(),
      fetchRequirements()
    ]);
  }, []);

  useEffect(() => {
    if (activeTab === 'orders') fetchMyOrders();
  }, [activeTab]);

  useEffect(() => {
    if (selectedSuppliers.length === 0) {
      setProducts([]);
      return;
    }
    fetchProducts();
  }, [selectedSuppliers, search]);

  const fetchSuppliers = async () => {
    try {
      const res = await api.get('/market/suppliers');
      setSuppliers(res.data.data || []);
    } catch (error) {
      toast.error(translateText("Failed to load suppliers"));
    }
  };

  const fetchProducts = async () => {
    setLoadingProducts(true);
    try {
      const res = await api.get('/market/products', {
        params: {
          suppliers: selectedSuppliers.join(','),
          search
        }
      });
      setProducts(res.data.data || []);
    } catch (error) {
      toast.error(translateText("Failed to load products"));
    } finally {
      setLoadingProducts(false);
    }
  };

  const fetchMyOrders = async () => {
    try {
      const res = await api.get('/market/orders/my');
      setOrders(sortOrdersPendingFirst(res.data.data || []));
    } catch (error) {
      toast.error(translateText("Failed to load orders"));
    }
  };

  const fetchNearbyShops = async () => {
    try {
      const res = await api.get('/appointments/shops', { params: { distanceKm: 'all' } });
      setNearbyShops(res.data.data || []);
    } catch {
      setNearbyShops([]);
    }
  };

  const fetchRequirements = async () => {
    try {
      const res = await api.get('/requirements/my');
      setRequirements(res.data.data || []);
    } catch {
      setRequirements([]);
    }
  };

  const toggleSupplier = (supplierId) => {
    setSelectedSuppliers((prev) =>
      prev.includes(supplierId) ? prev.filter((id) => id !== supplierId) : [...prev, supplierId]
    );
  };

  const setAllSuppliers = () => {
    if (selectedSuppliers.length === suppliers.length) {
      setSelectedSuppliers([]);
      return;
    }
    setSelectedSuppliers(suppliers.map((supplier) => supplier._id));
  };

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev[product._id];
      const currentQty = existing?.quantity || 0;
      if (currentQty + 1 > product.stock) {
        toast.error(translateText("Only {{quantity}} {{unit}} in stock", {
          quantity: formatQuantity(product.stock, product.unit),
          unit: translateText(product.unit)
        }));
        return prev;
      }

      return {
        ...prev,
        [product._id]: {
          product,
          quantity: currentQty + 1
        }
      };
    });
  };

  const updateCartQty = (productId, delta) => {
    setCart((prev) => {
      const entry = prev[productId];
      if (!entry) return prev;

      const nextQty = entry.quantity + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }

      if (nextQty > entry.product.stock) {
        toast.error(translateText("Only {{quantity}} {{unit}} in stock", {
          quantity: formatQuantity(entry.product.stock, entry.product.unit),
          unit: translateText(entry.product.unit)
        }));
        return prev;
      }

      return {
        ...prev,
        [productId]: { ...entry, quantity: nextQty }
      };
    });
  };

  const cartItems = Object.values(cart);
  const cartTotal = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity * item.product.sellingPrice, 0),
    [cartItems]
  );
  const cartQuantity = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );
  const pendingOrders = useMemo(
    () => orders.filter((order) => !['completed', 'cancelled'].includes(order.status)).length,
    [orders]
  );
  const lowStockCount = useMemo(
    () => products.filter((product) => Number(product.stock) <= 5).length,
    [products]
  );
  const nearbyProductCount = useMemo(
    () => nearbyShops.reduce((sum, shop) => sum + Number(shop.productCount || 0), 0),
    [nearbyShops]
  );
  const openRequirements = useMemo(
    () => requirements.filter((requirement) => ['pending', 'processing', 'ready'].includes(requirement.status)).length,
    [requirements]
  );

  const placeOrder = async () => {
    if (cartItems.length === 0) {
      toast.error(translateText("Add items to cart"));
      return;
    }

    setPlacingOrder(true);
    try {
      await api.post('/market/orders', {
        items: cartItems.map((item) => ({
          product: item.product._id,
          quantity: item.quantity
        }))
      });
      toast.success(translateText("Order placed successfully"));
      setCart({});
      if (selectedSuppliers.length > 0) {
        fetchProducts();
      }
      setActiveTab('orders');
    } catch (error) {
      toast.error(error.response?.data?.message || translateText("Failed to place order"));
    } finally {
      setPlacingOrder(false);
    }
  };

  const metrics = [
    {
      label: t('nearby_shops'),
      value: nearbyShops.length,
      subLabel: nearbyShops.length > 0
        ? `${nearbyProductCount} ${translateText("available products")}`
        : translateText("No nearby shops"),
      icon: Store,
      color: 'teal',
      onClick: () => navigate('/explore')
    },
    {
      label: translateText("Available Products"),
      value: nearbyProductCount,
      subLabel: nearbyShops.length > 0
        ? `${nearbyShops.length} ${translateText("nearby shops")}`
        : translateText("No products available"),
      icon: Boxes,
      color: 'blue',
      onClick: () => setActiveTab('market')
    },
    {
      label: 'Cart Units',
      value: cartQuantity,
      subLabel: formatCurrency(cartTotal),
      icon: ShoppingCart,
      color: 'amber',
      onClick: () => setActiveTab('cart')
    },
    {
      label: translateText("Open Requests"),
      value: openRequirements,
      subLabel: `${requirements.length} ${translateText("total")}`,
      icon: ClipboardList,
      color: 'purple',
      onClick: () => navigate('/my-orders')
    }
  ];

  const activeTabLabel = translateText(
    customerTabs.find((tab) => tab.key === activeTab)?.label || 'Customer Portal'
  );

  const handleTabChange = (tabKey) => {
    setActiveTab(tabKey);
    setSidebarOpen(false);
  };

  return (
    <div className="space-y-4">
          <div className="card">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h1 className="text-xl md:text-2xl font-bold">{activeTabLabel}</h1>
                <p className="text-sm text-[color:var(--muted-text)] dark:text-gray-400">{translateText("Welcome back,")}{" "}{user?.name}</p>
              </div>
            </div>

            <div className="customer-metric-grid mt-4">
              {metrics.map(({ label, value, subLabel, icon: Icon, color, onClick }) => (
                <button
                  key={label}
                  type="button"
                  className={`customer-metric-card customer-metric-card-${color}`}
                  onClick={onClick}
                  aria-label={`${translateText(label)}: ${value}`}
                >
                  <span className="customer-metric-top">
                    <span className="customer-metric-icon"><Icon className="h-5 w-5" /></span>
                    <span className="customer-metric-arrow" aria-hidden="true">→</span>
                  </span>
                  <span className="customer-metric-value">{value}</span>
                  <span className="customer-metric-label">{translateText(label)}</span>
                  <span className="customer-metric-sub">{subLabel}</span>
                </button>
              ))}
            </div>
          </div>

          {activeTab === 'market' && (
            <div className="grid lg:grid-cols-3 gap-4">
              <div className="card lg:col-span-1">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-semibold">{translateText("Suppliers")}</h2>
                  <button
                    type="button"
                    onClick={setAllSuppliers}
                    className="text-xs font-medium text-[color:var(--brand-teal)] hover:underline"
                  >
                    {selectedSuppliers.length === suppliers.length ? translateText("Clear all") : translateText("Select all")}
                  </button>
                </div>

                {suppliers.length === 0 ? (
                  <p className="text-sm text-[color:var(--muted-text)] dark:text-gray-400">{translateText("No suppliers available.")}</p>
                ) : (
                  <div className="space-y-2 max-h-[21rem] overflow-y-auto pr-1">
                    {suppliers.map((supplier) => {
                      const selected = selectedSuppliers.includes(supplier._id);
                      return (
                        <button
                          key={supplier._id}
                          type="button"
                          onClick={() => toggleSupplier(supplier._id)}
                          className={`w-full rounded-lg border px-3 py-2 text-left transition-colors ${
                            selected
                              ? 'border-[color:var(--brand-teal)] bg-[color:var(--brand-mist-soft)]'
                              : 'border-[color:var(--panel-border-light)] dark:border-[color:var(--panel-border-dark)] hover:bg-[color:var(--brand-mist-soft)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium">{supplier.name}</span>
                            <span
                              className={`h-2.5 w-2.5 rounded-full ${
                                selected ? 'bg-[color:var(--brand-teal)]' : 'bg-gray-300 dark:bg-gray-600'
                              }`}
                            />
                          </div>
                          <p className="mt-1 text-xs text-[color:var(--muted-text)] dark:text-gray-400">
                            {supplier.phone || translateText("No phone")}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
                <p className="text-xs text-[color:var(--muted-text)] dark:text-gray-400 mt-3">{translateText("Select one or multiple suppliers to browse products.")}</p>
              </div>

              <div className="card lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div>
                    <h2 className="font-semibold">{translateText("Products")}</h2>
                    <p className="text-xs text-[color:var(--muted-text)] dark:text-gray-400">
                      {selectedSuppliers.length > 0
                        ? `${products.length} products available`
                        : translateText("Select suppliers to load products")}
                    </p>
                  </div>

                  <div className="relative w-full sm:w-auto sm:min-w-[260px]">
                    <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-[color:var(--muted-text)] dark:text-gray-400" />
                    <input
                      type="text"
                      className="input-field pl-9"
                      placeholder={translateText("Search product...")}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      disabled={selectedSuppliers.length === 0}
                    />
                  </div>
                </div>

                {selectedSuppliers.length === 0 ? (
                  <p className="text-sm text-[color:var(--muted-text)] dark:text-gray-400">{translateText("Select supplier(s) to view products.")}</p>
                ) : loadingProducts ? (
                  <LoadingIndicator size="small" className="py-3" />
                ) : products.length === 0 ? (
                  <p className="text-sm text-[color:var(--muted-text)] dark:text-gray-400">{translateText("No products found.")}</p>
                ) : (
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                    {products.map((product) => {
                      const inCartQty = cart[product._id]?.quantity || 0;
                      return (
                        <article
                          key={product._id}
                          className="rounded-lg border border-[color:var(--panel-border-light)] dark:border-[color:var(--panel-border-dark)] p-2.5 sm:p-3 bg-white/65 dark:bg-black/15"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              const suppliersQuery = encodeURIComponent(selectedSuppliers.join(','));
                              navigate(`/product/${product._id}?source=market&suppliers=${suppliersQuery}`, {
                                state: { product, from: `${location.pathname}${location.search}` }
                              });
                            }}
                            className="block w-full text-left"
                            aria-label={`${translateText("View details")}: ${product.name}`}
                          >
                            {product.images?.[0] ? (
                              <img
                                src={getMediaUrl(product.images[0])}
                                alt={product.name}
                                className="h-24 w-full rounded-lg bg-gray-100 p-1 object-contain dark:bg-gray-800 sm:h-32"
                              />
                            ) : (
                              <div className="flex h-24 w-full items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-800 sm:h-32">
                                <Package className="h-8 w-8 text-gray-300 dark:text-gray-600" />
                              </div>
                            )}
                            <span className="mt-2 block truncate font-medium">{product.name}</span>
                            <span className="mt-1 block font-semibold">{formatCurrency(product.sellingPrice)}</span>
                          </button>

                          <div className="mt-3 flex items-center justify-between gap-2">
                            {inCartQty > 0 && (
                              <p className="text-xs text-[color:var(--brand-teal)]">{translateText("In cart:")}{" "}{inCartQty}</p>
                            )}
                            <button className="btn-primary w-full text-xs py-1.5 px-2 sm:px-3" onClick={() => addToCart(product)}>{translateText("Add")}</button>
                          </div>

                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'cart' && (
            <div className="card">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5 text-[color:var(--brand-teal)]" />
                  <h2 className="font-semibold">{translateText("Cart")}</h2>
                </div>
                <p className="text-xs text-[color:var(--muted-text)] dark:text-gray-400">{cartQuantity}{" "}{translateText("items")}</p>
              </div>

              {cartItems.length === 0 ? (
                <p className="text-sm text-[color:var(--muted-text)] dark:text-gray-400">{translateText("Cart is empty.")}</p>
              ) : (
                <div className="space-y-2">
                  {cartItems.map((item) => (
                    <div
                      key={item.product._id}
                      className="flex items-center justify-between rounded-lg border border-[color:var(--panel-border-light)] dark:border-[color:var(--panel-border-dark)] p-2.5"
                    >
                      <div>
                        <p className="text-sm font-medium">{item.product.name}</p>
                        <p className="text-xs text-[color:var(--muted-text)] dark:text-gray-400">
                          {formatCurrency(item.product.sellingPrice)} / {translateText(item.product.unit)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          className="btn-secondary py-1 px-2"
                          onClick={() => updateCartQty(item.product._id, -1)}
                          aria-label={`Decrease ${item.product.name}`}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-semibold">{item.quantity}</span>
                        <button
                          className="btn-secondary py-1 px-2"
                          onClick={() => updateCartQty(item.product._id, 1)}
                          aria-label={`Increase ${item.product.name}`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <p className="font-semibold">{translateText("Total:")}{" "}{formatCurrency(cartTotal)}</p>
                    <button className="btn-success" onClick={placeOrder} disabled={placingOrder}>
                      {placingOrder ? translateText("Placing...") : translateText("Place Order")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="card">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-[color:var(--brand-teal)]" />
                  <h2 className="font-semibold">{translateText("My Orders")}</h2>
                </div>
                <p className="text-xs text-[color:var(--muted-text)] dark:text-gray-400">{orders.length}{" "}{translateText("total")}</p>
              </div>

              {orders.length === 0 ? (
                <p className="text-sm text-[color:var(--muted-text)] dark:text-gray-400">{translateText("No orders yet.")}</p>
              ) : (
                <div className="space-y-2 max-h-[28rem] overflow-y-auto pr-1">
                  {orders.map((order) => (
                    <div
                      key={order._id}
                      className="rounded-lg border border-[color:var(--panel-border-light)] dark:border-[color:var(--panel-border-dark)] p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold">{order.orderNumber}</p>
                        <span className={`badge ${statusClassMap[order.status] || 'badge-blue'}`}>
                          {translateText(order.status)}
                        </span>
                      </div>
                      <p className="text-xs text-[color:var(--muted-text)] dark:text-gray-400 mt-1">{translateText("Supplier:")}{order.supplier?.name || translateText("N/A")}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold">{formatCurrency(order.totalAmount)}</p>
                        <p className="text-xs text-[color:var(--muted-text)] dark:text-gray-400">
                          {formatDate(order.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="card">
              <h2 className="font-semibold mb-3">{translateText("Profile")}</h2>
              <div className="space-y-2 text-sm">
                <p><span className="font-medium">{translateText("Name:")}</span> {user?.name}</p>
                <p><span className="font-medium">{translateText("Phone:")}</span> {user?.phone}</p>
                <p><span className="font-medium">{translateText("Role:")}</span> {translateText({
                  admin: 'Admin',
                  shopOwner: 'Shop Owner',
                  staff: 'Staff',
                  customer: 'Customer'
                }[user?.role] || user?.role)}</p>
                <p><span className="font-medium">{translateText("Selected Suppliers:")}</span> {selectedSuppliers.length}</p>
              </div>
            </div>
          )}
    </div>
  );
}
