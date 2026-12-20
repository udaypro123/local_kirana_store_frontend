import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/shared/api/axios';
import toast from 'react-hot-toast';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import { getDisplayText, normalizeRequirementItems } from '@/shared/utils/requirementItems';
import {
  ChevronDown, ClipboardList, Package, ShoppingBag, Store
} from 'lucide-react';

const orderStatusStyles = {
  pending: 'badge-yellow',
  confirmed: 'badge-blue',
  completed: 'badge-green',
  cancelled: 'badge-red'
};

const requirementStatus = {
  pending: { label: 'Pending', badge: 'badge-yellow' },
  processing: { label: 'Processing', badge: 'badge-blue' },
  ready: { label: 'Ready for Pickup', badge: 'badge-green' },
  completed: { label: 'Completed', badge: 'badge-green' },
  cancelled: { label: 'Cancelled', badge: 'badge-red' }
};

const sortOrdersPendingFirst = (orders) => [...orders].sort((a, b) => (
  Number(b.status === 'pending') - Number(a.status === 'pending') ||
  new Date(b.createdAt) - new Date(a.createdAt)
));

export default function MyOrders() {
  const { language, t } = useLanguage();
  const navigate = useNavigate();
  const isHindi = language === 'hi';
  const [activeTab, setActiveTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [requirements, setRequirements] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [requirementsLoading, setRequirementsLoading] = useState(true);
  const [requirementFilter, setRequirementFilter] = useState('');
  const [expanded, setExpanded] = useState({});

  useEffect(() => {
    if (activeTab !== 'orders') return undefined;
    let active = true;
    setOrdersLoading(true);
    api.get('/market/orders/my')
      .then((response) => {
        if (active) setOrders(sortOrdersPendingFirst(response.data.data || []));
      })
      .catch((error) => toast.error(error.response?.data?.message || translateText("Failed to load orders")))
      .finally(() => {
        if (active) setOrdersLoading(false);
      });
    return () => { active = false; };
  }, [activeTab]);

  useEffect(() => {
    let active = true;
    setRequirementsLoading(true);
    api.get('/requirements/my')
      .then((response) => {
        if (active) setRequirements(response.data.data || []);
      })
      .catch((error) => toast.error(error.response?.data?.message || translateText("Failed to load requests")))
      .finally(() => {
        if (active) setRequirementsLoading(false);
      });
    return () => { active = false; };
  }, [activeTab]);

  const cancelRequirement = async (id) => {
    if (!window.confirm(isHindi
      ? 'क्या आप इस अनुरोध को रद्द करने के लिए निश्चित हैं?'
      : translateText("Are you sure you want to cancel this request?"))) return;
    try {
      const response = await api.put(`/requirements/${id}/cancel`);
      setRequirements((current) => current.map((item) => (
        item._id === id ? { ...item, status: response.data.data.status } : item
      )));
      toast.success(isHindi ? 'अनुरोध रद्द कर दिया गया' : translateText("Request cancelled"));
    } catch (error) {
      toast.error(error.response?.data?.message || translateText("Failed to cancel request"));
    }
  };

  const toggleExpand = (id) => {
    setExpanded((current) => ({ ...current, [id]: !current[id] }));
  };

  const formatDate = (date) => new Date(date).toLocaleString(isHindi ? 'hi-IN' : 'en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  const pendingShopRequests = requirements.filter((request) => request.status === 'pending');
  const filteredRequirements = requirementFilter
    ? requirements.filter((request) => request.status === requirementFilter)
    : requirements;

  const tabs = [
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'requirements', label: 'Shop Requests', icon: ClipboardList }
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">{isHindi ? 'मेरे ऑर्डर' : translateText("My Orders")}</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {isHindi ? 'अपने ऑर्डर और दुकानों को भेजे अनुरोध देखें' : translateText("Track your orders and requests sent to shops")}
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-gray-100 dark:border-gray-800">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium ${
              activeTab === id
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            <Icon className="h-4 w-4" />
            {translateText(label)}
          </button>
        ))}
      </div>

      {activeTab === 'orders' && (
        ordersLoading || requirementsLoading ? (
          <LoadingState />
        ) : orders.length || pendingShopRequests.length ? (
          <div className="space-y-3">
            {pendingShopRequests.map((request) => {
              const items = normalizeRequirementItems(request.items).filter((item) => item.isValid);
              return (
                <article key={`shop-request-${request._id}`} className="card space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-semibold">{request.shop?.name || translateText("Shop")}</h2>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{formatDate(request.createdAt)}</p>
                    </div>
                    <span className="badge badge-yellow">{translateText('pending')}</span>
                  </div>
                  <div className="divide-y divide-gray-100 dark:divide-gray-800">
                    {items.length ? items.map((item, index) => (
                      <div key={`${item.key}-${index}`} className="flex justify-between gap-3 py-2 text-sm">
                        <span className="font-medium">{item.name}</span>
                        <span className="text-gray-600 dark:text-gray-300">×{item.quantity}</span>
                      </div>
                    )) : <p className="py-2 text-sm text-gray-500 dark:text-gray-300">{t('no_data_available')}</p>}
                  </div>
                  {getDisplayText(request.userNote) && (
                    <p className="text-xs text-gray-600 dark:text-gray-300">
                      <strong>{isHindi ? 'आपका नोट:' : translateText("Your note:")}</strong> {getDisplayText(request.userNote)}
                    </p>
                  )}
                </article>
              );
            })}
            {orders.map((order) => (
              <article key={order._id} className="card space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold">{order.orderNumber}</h2>
                    <p className="text-xs text-gray-500">
                      {new Date(order.createdAt).toLocaleString()}
                      {order.supplier?.name ? ` · ${order.supplier.name}` : ''}
                    </p>
                  </div>
                  <span className={`badge ${orderStatusStyles[order.status] || 'badge-blue'}`}>
                    {translateText(order.status)}
                  </span>
                </div>
                <div className="divide-y divide-gray-100 dark:divide-gray-800">
                  {order.items?.map((item, index) => (
                    <div key={`${item.product || item.name}-${index}`} className="flex justify-between gap-3 py-2 text-sm">
                      <span className="flex items-center gap-2">
                        <Package className="h-4 w-4 text-gray-400" />
                        {item.name} × {item.quantity}
                      </span>
                      <span>₹{item.total}</span>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between border-t border-gray-100 pt-3 font-semibold dark:border-gray-800">
                  <span>{isHindi ? 'कुल' : translateText("Total")}</span>
                  <span>₹{order.totalAmount}</span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={ShoppingBag}
            message={isHindi ? 'अभी कोई ऑर्डर नहीं है' : "You have no orders yet"}
          />
        )
      )}

      {activeTab === 'requirements' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {isHindi ? 'दुकानों को भेजे अनुरोधों की स्थिति देखें' : translateText("Track requests you have sent to shops")}
            </p>
            <button type="button" onClick={() => navigate('/explore')} className="btn-primary flex items-center gap-1.5 text-sm">
              <Store className="h-4 w-4" />
              {isHindi ? 'नया अनुरोध' : translateText("New Request")}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {['', 'pending', 'processing', 'ready', 'completed', 'cancelled'].map((status) => (
              <button
                key={status || "all"}
                type="button"
                onClick={() => setRequirementFilter(status)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  requirementFilter === status
                    ? 'bg-[color:var(--brand-teal)] text-white'
                    : 'bg-[color:var(--btn-secondary-bg)] text-gray-900 hover:bg-[color:var(--btn-secondary-hover)] dark:bg-[#1A2830] dark:text-gray-100 dark:hover:bg-[#243640]'
                }`}
              >
                {status ? requirementStatus[status].label : (isHindi ? 'सभी' : 'All')}
              </button>
            ))}
          </div>

          {requirementsLoading ? (
            <LoadingState />
          ) : filteredRequirements.length ? (
            <div className="space-y-3">
              {filteredRequirements.map((request) => {
                const config = requirementStatus[request.status] || requirementStatus.pending;
                const isExpanded = expanded[request._id];
                const items = normalizeRequirementItems(request.items);
                const userNote = getDisplayText(request.userNote);
                const shopNote = getDisplayText(request.shopNote);
                return (
                  <article key={request._id} className="card">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="rounded-lg bg-primary-50 p-2 dark:bg-primary-900/20">
                          <Store className="h-5 w-5 text-primary-600" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{request.shop?.name || translateText("Shop")}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{formatDate(request.createdAt)}</p>
                        </div>
                      </div>
                      <span className={`badge ${config.badge} shrink-0`}>
                        {translateText(config.label)}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <p className="text-sm text-gray-600 dark:text-gray-300">
                        {items.length} {isHindi ? 'आइटम' : `item${items.length === 1 ? '' : 's'}`}
                      </p>
                      <button type="button" onClick={() => toggleExpand(request._id)} className="flex items-center gap-1 text-xs text-primary-700 dark:text-primary-200">
                        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                        {isExpanded ? (isHindi ? 'छिपाएं' : 'Hide') : (isHindi ? 'विवरण' : 'Details')}
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 space-y-2">
                        <div className="divide-y divide-gray-100 rounded-lg border border-gray-100 dark:divide-gray-700 dark:border-gray-700">
                          {items.length ? items.map((item, index) => (
                            <div key={`${item.key}-${index}`} className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
                              <div className="min-w-0 flex-1">
                                <p className="font-medium">{item.name}</p>
                                {item.notes && <p className="text-xs text-gray-500 dark:text-gray-300">{item.notes}</p>}
                              </div>
                              <span className="shrink-0 text-gray-500 dark:text-gray-300">×{item.quantity}</span>
                            </div>
                          )) : <p className="px-3 py-4 text-sm text-gray-500 dark:text-gray-300">{t('no_data_available')}</p>}
                        </div>
                        {userNote && (
                          <p className="text-xs text-gray-500 dark:text-gray-300"><strong>{isHindi ? 'आपका नोट:' : translateText("Your note:")}</strong> {userNote}</p>
                        )}
                        {shopNote && (
                          <p className="text-xs text-green-600 dark:text-green-400">
                            <strong>{isHindi ? 'दुकान का जवाब:' : translateText("Shop reply:")}</strong> {shopNote}
                          </p>
                        )}
                        {request.status === 'ready' && (
                          <div className="rounded-lg border border-green-200 bg-green-50 p-3 dark:border-green-800 dark:bg-green-900/20">
                            <p className="text-sm font-medium text-green-700 dark:text-green-300">
                              {isHindi ? `${request.shop?.name || 'दुकान'} पर आपका सामान तैयार है।` : `Your items are ready! Visit ${request.shop?.name || 'the shop'} to pick them up.`}
                            </p>
                            {request.shop?.phone && <p className="mt-1 text-xs text-green-600">{isHindi ? 'फोन:' : translateText("Phone:")} {request.shop.phone}</p>}
                          </div>
                        )}
                        {!['completed', 'cancelled'].includes(request.status) && (
                          <button type="button" onClick={() => cancelRequirement(request._id)} className="btn-danger px-3 py-1.5 text-xs">
                            {isHindi ? 'अनुरोध रद्द करें' : translateText("Cancel Request")}
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={ClipboardList}
              message={isHindi ? 'कोई अनुरोध नहीं मिला' : "No requests found"}
              action={() => navigate('/explore')}
              actionLabel={isHindi ? 'दुकानें देखें' : "Browse Shops"}
            />
          )}
        </div>
      )}
    </div>
  );
}

function LoadingState() {
  return <LoadingIndicator variant="page" size="large" className="h-64" />;
}

function EmptyState({ icon: Icon, message, action, actionLabel }) {
  return (
    <div className="card py-12 text-center">
      <Icon className="mx-auto mb-3 h-10 w-10 text-gray-300" />
      <p className="text-sm text-gray-500">{message}</p>
      {action && (
        <button type="button" onClick={action} className="btn-primary mt-4 text-sm">
          {actionLabel}
        </button>
      )}
    </div>
  );
}
