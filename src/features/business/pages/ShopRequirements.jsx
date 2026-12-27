import { useState, useEffect } from 'react';
import api from '@/shared/api/axios';
import toast from 'react-hot-toast';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import { getDisplayText, normalizeRequirementItems } from '@/shared/utils/requirementItems';
import {
  ClipboardList, Clock, CheckCircle, XCircle, Package,
  User, Phone, Loader2, ChevronDown, Search, Receipt,
  Plus, Trash2, Printer, X
} from 'lucide-react';

const statusConfig = {
  pending: { label: 'Pending', badge: 'badge-yellow', icon: Clock },
  processing: { label: 'Processing', badge: 'badge-blue', icon: Package },
  ready: { label: 'Ready', badge: 'badge-green', icon: CheckCircle },
  completed: { label: 'Completed', badge: 'badge-green', icon: CheckCircle },
  cancelled: { label: 'Cancelled', badge: 'badge-red', icon: XCircle }
};

const statusFlow = {
  pending: ['processing', 'cancelled'],
  processing: ['ready', 'cancelled'],
  ready: ['completed']
};

export default function ShopRequirements() {
  const { t, language } = useLanguage();
  const [requirements, setRequirements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState({});
  const [noteInputs, setNoteInputs] = useState({});
  const [selectedItems, setSelectedItems] = useState({});
  const [billingRequirement, setBillingRequirement] = useState(null);
  const [billItems, setBillItems] = useState([]);
  const [manualItem, setManualItem] = useState({ name: '', quantity: '1', unit: 'piece', price: '' });
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [creatingBill, setCreatingBill] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [shop, setShop] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    api.get('/shop')
      .then((response) => setShop(response.data.data))
      .catch((error) => toast.error(error.response?.data?.message || translateText("Failed to load shop details")));
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => fetchRequirements(controller.signal), search ? 250 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filter, search]);

  useEffect(() => {
    if (!deleteTarget) return undefined;
    const handleEscape = (event) => {
      if (event.key === 'Escape' && !deleteLoading) setDeleteTarget(null);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [deleteTarget, deleteLoading]);

  const fetchRequirements = async (signal) => {
    setLoading(true);
    try {
      const params = {};
      if (filter) params.status = filter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get('/requirements/shop', { params, signal });
      setRequirements(res.data.data || []);
    } catch (error) {
      if (error.code !== 'ERR_CANCELED') toast.error(error.response?.data?.message || translateText("Failed to load requirements"));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };

  const updateStatus = async (id, status) => {
    if (
      status === 'cancelled' &&
      !window.confirm(language === 'hi'
        ? 'क्या आप इस अनुरोध को रद्द करने के लिए निश्चित हैं?'
        : translateText("Are you sure you want to cancel this request?"))
    ) {
      return;
    }
    try {
      const shopNote = noteInputs[id] || undefined;
      await api.put(`/requirements/${id}/status`, { status, shopNote });
      toast.success(`Marked as ${status}`);
      setNoteInputs(prev => { const copy = { ...prev }; delete copy[id]; return copy; });
      fetchRequirements();
    } catch (err) {
      toast.error(err.response?.data?.message || translateText("Failed to update"));
    }
  };

  const deleteCancelledRequirement = async (id) => {
    setDeleteLoading(true);
    try {
      await api.delete(`/requirements/${id}/cancelled`);
      setRequirements((current) => current.filter((item) => item._id !== id));
      toast.success(translateText("Cancelled request deleted"));
      setDeleteTarget(null);
    } catch (error) {
      toast.error(error.response?.data?.message || translateText("Failed to delete cancelled request"));
    } finally {
      setDeleteLoading(false);
    }
  };

  const toggleExpand = (id) => {
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleItemSelected = (requirementId, index) => {
    setSelectedItems((current) => ({
      ...current,
      [requirementId]: {
        ...(current[requirementId] || {}),
        [index]: !(current[requirementId]?.[index] ?? true)
      }
    }));
  };

  const openBillEditor = (requirement) => {
    if (requirement.bill) {
      toast.error(t('requirement_bill_duplicate'));
      return;
    }
    if (requirement.status !== 'completed') {
      toast.error(translateText("Complete the requirement before generating a bill"));
      return;
    }
    const selected = selectedItems[requirement._id] || {};
    const items = normalizeRequirementItems(requirement.items)
      .filter((item) => item.isValid && (selected[item.index] ?? true))
      .map((item) => {
        const priceMatch = item.notes.match(/₹\s*(\d+(?:\.\d+)?)/);
        const unitMatch = item.notes.match(/\/\s*([a-zA-Z]+)/);
        const parsedQuantity = Number.parseFloat(item.quantity);
        return {
          id: `${requirement._id}-${item.index}`,
          name: item.name,
          quantity: Number.isFinite(parsedQuantity) && parsedQuantity > 0 ? parsedQuantity : 1,
          unit: unitMatch?.[1]?.toLowerCase() || 'piece',
          price: priceMatch ? Number(priceMatch[1]) : ''
        };
      });

    if (!items.length) {
      toast.error(translateText("Select at least one item to generate a bill"));
      return;
    }
    setBillingRequirement(requirement);
    setBillItems(items);
    setManualItem({ name: '', quantity: '1', unit: 'piece', price: '' });
  };

  const updateBillItem = (id, field, value) => {
    setBillItems((current) => current.map((item) => (
      item.id === id ? { ...item, [field]: value } : item
    )));
  };

  const removeBillItem = (id) => {
    setBillItems((current) => current.filter((item) => item.id !== id));
  };

  const addManualItem = () => {
    const quantity = Number(manualItem.quantity);
    const price = Number(manualItem.price);
    if (!manualItem.name.trim() || !Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(price) || price < 0) {
      toast.error(translateText("Enter a valid item name, quantity, and price"));
      return;
    }
    setBillItems((current) => [...current, {
      ...manualItem,
      id: `manual-${Date.now()}-${Math.random()}`,
      name: manualItem.name.trim(),
      quantity,
      price,
      isCustomItem: true
    }]);
    setManualItem({ name: '', quantity: '1', unit: 'piece', price: '' });
  };

  const billTotal = billItems.reduce((sum, item) => {
    const quantity = Number(item.quantity);
    const price = Number(item.price);
    return sum + (Number.isFinite(quantity) && Number.isFinite(price) ? quantity * price : 0);
  }, 0);

  const createBill = async () => {
    if (
      !billingRequirement ||
      billingRequirement.status !== 'completed' ||
      !billItems.some((item) => !item.id.startsWith('manual-'))
    ) {
      toast.error(translateText("Complete the requirement and select at least one requested item"));
      return;
    }
    const hasInvalidItem = billItems.some((item) => (
      !item.name.trim() ||
      !Number.isFinite(Number(item.quantity)) ||
      Number(item.quantity) <= 0 ||
      item.price === '' ||
      !Number.isFinite(Number(item.price)) ||
      Number(item.price) < 0
    ));
    if (hasInvalidItem) {
      toast.error(translateText("Check item names, quantities, and prices"));
      return;
    }
    setCreatingBill(true);
    try {
      const response = await api.post('/bills', {
        requirementId: billingRequirement._id,
        customerName: billingRequirement.user?.name || 'Walk-in customer',
        customerPhone: billingRequirement.user?.phone,
        paymentMethod,
        notes: `Created from customer requirement ${billingRequirement._id}`,
        items: billItems.map((item) => ({
          name: item.name.trim(),
          quantity: Number(item.quantity),
          unit: item.unit || 'piece',
          price: Number(item.price),
          isCustomItem: true
        }))
      });
      setReceipt(response.data.data);
      setBillingRequirement(null);
      toast.success(translateText("Bill generated successfully"));
      fetchRequirements();
    } catch (error) {
      toast.error(error.response?.data?.message || translateText("Failed to generate bill"));
    } finally {
      setCreatingBill(false);
    }
  };

  const formatDate = (d) => new Date(d).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  const printReceipt = () => {
    document.body.classList.add('receipt-print-mode');
    window.print();
    window.setTimeout(() => document.body.classList.remove('receipt-print-mode'), 1000);
  };

  if (loading) return <LoadingIndicator variant="page" size="large" className="h-64" />;

  const activeCount = requirements.filter(r => !['completed', 'cancelled'].includes(r.status)).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('requirements') || translateText("Customer Requirements")}</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {activeCount}{" "}{translateText("active request")}{activeCount !== 1 ? 's' : ''}{translateText("from customers")}</p>
      </div>

      <div className="card space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="input-field pl-10"
            placeholder={translateText("Search customer by name or mobile number")}
            aria-label={translateText("Search customer by name or mobile number")}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {['', 'pending', 'processing', 'ready', 'completed', 'cancelled'].map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filter === s
                ? 'bg-[color:var(--brand-teal)] text-white'
                : 'bg-[color:var(--btn-secondary-bg)] text-gray-900 hover:bg-[color:var(--btn-secondary-hover)] dark:bg-[#1A2830] dark:text-gray-100 dark:hover:bg-[#243640]'
            }`}
          >
            {s ? translateText(statusConfig[s].label) : translateText("All")}
          </button>
          ))}
        </div>
      </div>

      {requirements.length === 0 ? (
        <div className="card text-center py-12">
          <ClipboardList className="h-12 w-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
          <p className="text-gray-500 dark:text-gray-400">{translateText("No requirements found")}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {requirements.map((req) => {
            const cfg = statusConfig[req.status] || statusConfig.pending;
            const isExpanded = expanded[req._id];
            const nextStatuses = statusFlow[req.status] || [];
            const items = normalizeRequirementItems(req.items);
            const displayItems = items.filter((item) => item.isValid && item.name.trim());
            const detailsId = `requirement-details-${req._id}`;
            const selectedCount = displayItems.reduce(
              (count, item) => count + (
                item.isValid && (selectedItems[req._id]?.[item.index] ?? true) ? 1 : 0
              ),
              0
            );
            return (
              <div key={req._id} className="card">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 rounded-lg bg-primary-50 dark:bg-primary-900/20">
                      <User className="h-5 w-5 text-primary-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{req.user?.name || translateText("Customer")}</p>
                      <p className="text-xs text-gray-500 flex items-center gap-1 dark:text-gray-400">
                        <Phone className="h-3 w-3" /> {req.user?.phone || translateText("N/A")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`badge ${cfg.badge}`}>{translateText(cfg.label)}</span>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    {items.length}{" "}{translateText(items.length === 1 ? 'item' : 'items')} · {formatDate(req.createdAt)}
                  </p>
                  <button
                    type="button"
                    id={`${detailsId}-toggle`}
                    aria-expanded={Boolean(isExpanded)}
                    aria-controls={detailsId}
                    onClick={(event) => {
                      event.preventDefault();
                      toggleExpand(req._id);
                    }}
                    className="text-xs text-primary-700 flex items-center gap-1 dark:text-primary-200"
                  >
                    <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                    {isExpanded ? translateText("Hide") : translateText("Details")}
                  </button>
                </div>

                {isExpanded && (
                  <div id={detailsId} role="region" aria-labelledby={`${detailsId}-toggle`} className="mt-3 min-h-12 space-y-3">
                    {/* Item list */}
                    <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 divide-y divide-gray-200 dark:divide-gray-700">
                      {displayItems.length ? displayItems.map((item) => (
                        <label key={item.key} className="flex cursor-pointer items-center gap-3 bg-white px-3 py-3 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
                          <input
                            type="checkbox"
                            checked={selectedItems[req._id]?.[item.index] ?? true}
                            onChange={() => toggleItemSelected(req._id, item.index)}
                            aria-label={`Include ${item.name} in bill`}
                            className="h-4 w-4 accent-primary-600"
                          />
                          <span className="min-w-0 flex-1 font-semibold">{item.name}</span>
                          <div className="text-right text-sm font-medium text-gray-700 dark:text-gray-200">
                            <span>×{item.quantity}</span>
                            {item.notes && <p className="text-xs font-semibold text-gray-600 dark:text-gray-300">{item.notes}</p>}
                          </div>
                        </label>
                      )) : <p className="px-3 py-4 text-sm text-gray-500 dark:text-gray-300">{t('no_data_available')}</p>}
                    </div>

                    {getDisplayText(req.userNote) && <p className="text-xs text-gray-500 dark:text-gray-300"><strong>{translateText("Customer note:")}</strong> {getDisplayText(req.userNote)}</p>}
                    {getDisplayText(req.shopNote) && <p className="text-xs text-green-600"><strong>{translateText("Your reply:")}</strong> {getDisplayText(req.shopNote)}</p>}

                    <button
                      type="button"
                      onClick={() => openBillEditor(req)}
                      disabled={Boolean(req.bill) || req.status !== 'completed' || selectedCount === 0}
                      className="btn-primary flex items-center gap-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                      title={req.bill
                        ? t('requirement_bill_duplicate')
                        : req.status !== 'completed'
                        ? translateText("Complete the requirement before generating a bill")
                        : selectedCount === 0
                          ? 'Select at least one requested item'
                          : 'Generate a bill for the selected requested items'}
                    >
                      {req.bill ? <CheckCircle className="h-4 w-4" /> : <Receipt className="h-4 w-4" />}
                      {req.bill
                        ? `${t('requirement_bill_generated')}${req.bill.billNumber ? ` · ${req.bill.billNumber}` : ''}`
                        : req.status !== 'completed'
                        ? translateText("Complete to Generate Bill")
                        : `Generate Bill (${selectedCount} selected)`}
                    </button>

                    {/* Action buttons */}
                    {nextStatuses.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder={translateText("Add a note for customer (optional)")}
                            value={noteInputs[req._id] || ''}
                            onChange={(e) => setNoteInputs(prev => ({ ...prev, [req._id]: e.target.value }))}
                            className="input-field text-sm flex-1"
                          />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {nextStatuses.map(status => (
                            <button
                              key={status}
                              onClick={() => updateStatus(req._id, status)}
                              className={status === 'cancelled' ? "btn-danger text-xs py-1.5 px-3" : "btn-primary text-xs py-1.5 px-3 flex items-center gap-1"}
                            >
                              {status === 'processing' && <><Package className="h-3.5 w-3.5" />{" "}{translateText("Start Processing")}</>}
                              {status === 'ready' && <><CheckCircle className="h-3.5 w-3.5" />{" "}{translateText("Mark Ready")}</>}
                              {status === 'completed' && <><CheckCircle className="h-3.5 w-3.5" />{" "}{translateText("Complete")}</>}
                              {status === 'cancelled' && translateText("Cancel")}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {req.status === 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(req)}
                        className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {t('delete')}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[3px]"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleteLoading) setDeleteTarget(null);
          }}
        >
          <section role="dialog" aria-modal="true" aria-labelledby="delete-shop-request-title" className="w-full max-w-md rounded-2xl border border-gray-100 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.30)] dark:border-gray-700 dark:bg-[#17242B]">
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 p-5 dark:border-gray-700">
              <div className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400">
                  <Trash2 className="h-5 w-5" />
                </span>
                <div>
                  <h2 id="delete-shop-request-title" className="text-base font-bold text-gray-900 dark:text-white">
                    {t('delete_cancelled_request_title')}
                  </h2>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {t('delete_cancelled_request_message')}
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setDeleteTarget(null)} disabled={deleteLoading} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10" aria-label={t('close')}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex justify-end gap-2 rounded-b-2xl bg-gray-50/70 px-5 py-4 dark:bg-white/[0.02]">
              <button type="button" onClick={() => setDeleteTarget(null)} disabled={deleteLoading} className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 dark:border-gray-700 dark:text-gray-200">
                {t('cancel')}
              </button>
              <button type="button" onClick={() => deleteCancelledRequirement(deleteTarget._id)} disabled={deleteLoading} className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                {deleteLoading ? t('loading') : t('delete')}
              </button>
            </div>
          </section>
        </div>
      )}

      {billingRequirement && (
        <div className="no-print fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-3 sm:p-6" onClick={() => setBillingRequirement(null)}>
          <section
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl dark:bg-gray-900 sm:p-7"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-gray-950 dark:text-white">{translateText("Prepare Customer Bill")}</h2>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  {billingRequirement.user?.name} · {billingRequirement.user?.phone || translateText("No mobile number")}
                </p>
                <p className="text-xs text-gray-500">{formatDate(billingRequirement.createdAt)}</p>
                <p className="mt-2 text-xs text-gray-600 dark:text-gray-300">{translateText("Edit item names, quantities, and rates or remove items. The total updates automatically before saving.")}</p>
              </div>
              <button type="button" onClick={() => setBillingRequirement(null)} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800" aria-label={translateText("Close bill editor")}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              {billItems.map((item) => (
                <div key={item.id} className="grid grid-cols-2 gap-2 rounded-xl border border-gray-200 p-3 dark:border-gray-700 sm:grid-cols-[minmax(0,1fr)_100px_100px_110px_40px]">
                  <label className="col-span-2 text-xs font-semibold text-gray-600 dark:text-gray-300 sm:col-span-1">{translateText("Item")}<input className="input-field mt-1 font-semibold text-gray-950 dark:text-white" value={item.name} onChange={(event) => updateBillItem(item.id, 'name', event.target.value)} />
                  </label>
                  <label className="text-xs font-semibold text-gray-600 dark:text-gray-300">{translateText("Qty")}<input type="number" min="0.001" step="any" className="input-field mt-1 font-semibold text-gray-950 dark:text-white" value={item.quantity} onChange={(event) => updateBillItem(item.id, 'quantity', event.target.value)} />
                  </label>
                  <label className="text-xs font-semibold text-gray-600 dark:text-gray-300">{translateText("Unit")}<input className="input-field mt-1 font-semibold text-gray-950 dark:text-white" value={item.unit} onChange={(event) => updateBillItem(item.id, 'unit', event.target.value)} />
                  </label>
                  <label className="text-xs font-semibold text-gray-600 dark:text-gray-300">{translateText("Price / unit")}<input type="number" min="0" step="0.01" className="input-field mt-1 font-semibold text-gray-950 dark:text-white" value={item.price} onChange={(event) => updateBillItem(item.id, 'price', event.target.value)} />
                  </label>
                  <button type="button" onClick={() => removeBillItem(item.id)} className="col-span-2 flex items-center justify-center self-end rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 sm:col-span-1" aria-label={`Remove ${item.name}`}>
                    <Trash2 className="h-5 w-5" />
                  </button>
                  <p className="col-span-2 text-right text-sm font-bold text-gray-950 dark:text-white sm:col-span-5">
                    {item.price === ''
                      ? translateText("Enter a price to calculate this item")
                      : `Line total: ₹${(Number(item.quantity) * Number(item.price)).toFixed(2)}`}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-xl border border-dashed border-gray-300 p-4 dark:border-gray-700">
              <h3 className="mb-3 font-semibold text-gray-950 dark:text-white">{translateText("Add manual item")}</h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_90px_100px_110px_auto]">
                <input className="input-field col-span-2 sm:col-span-1" placeholder={translateText("Item name")} value={manualItem.name} onChange={(event) => setManualItem({ ...manualItem, name: event.target.value })} />
                <input type="number" min="0.001" step="any" className="input-field" placeholder={translateText("Qty")} value={manualItem.quantity} onChange={(event) => setManualItem({ ...manualItem, quantity: event.target.value })} />
                <input className="input-field" placeholder={translateText("Unit")} value={manualItem.unit} onChange={(event) => setManualItem({ ...manualItem, unit: event.target.value })} />
                <input type="number" min="0" step="0.01" className="input-field" placeholder={translateText("Price")} value={manualItem.price} onChange={(event) => setManualItem({ ...manualItem, price: event.target.value })} />
                <button type="button" onClick={addManualItem} className="btn-secondary flex items-center justify-center gap-1">
                  <Plus className="h-4 w-4" />{translateText("Add")}</button>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-4 border-t border-gray-200 pt-4 dark:border-gray-700 sm:flex-row sm:items-end sm:justify-between">
              <label className="text-sm font-medium text-gray-800 dark:text-gray-200">{translateText("Payment method")}<select className="input-field mt-1 min-w-40" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
                  <option value="cash">{translateText("Cash")}</option>
                  <option value="upi">{translateText("UPI")}</option>
                  <option value="card">{translateText("Card")}</option>
                </select>
              </label>
              <div className="text-right">
                <p className="text-sm text-gray-600 dark:text-gray-300">{translateText("Items:")}{" "}{billItems.length}</p>
                <p className="text-2xl font-bold text-gray-950 dark:text-white">{translateText("Total: ₹")}{billTotal.toFixed(2)}</p>
              </div>
            </div>
            <button type="button" onClick={createBill} disabled={creatingBill || billItems.length === 0} className="btn-success mt-5 flex w-full items-center justify-center gap-2 py-3 text-base disabled:opacity-50">
              {creatingBill ? <Loader2 className="h-5 w-5 animate-spin" /> : <Receipt className="h-5 w-5" />}
              {creatingBill ? translateText("Generating...") : translateText("Generate & Save Bill")}
            </button>
          </section>
        </div>
      )}

      {receipt && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-3 sm:p-6" onClick={() => setReceipt(null)}>
          <section className="max-h-[95vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6" onClick={(event) => event.stopPropagation()}>
            <div id="generated-receipt" className="mx-auto max-w-sm border border-gray-200 bg-white p-6 text-gray-900">
              <div className="border-b-2 border-dashed border-gray-300 pb-4 text-center">
                <h2 className="text-2xl font-black tracking-wide">{shop?.name || translateText("kiranaGo Shop")}</h2>
                {shop?.address && <p className="mt-1 text-xs">{[shop.address.street, shop.address.city, shop.address.state, shop.address.pincode].filter(Boolean).join(', ')}</p>}
                {shop?.phone && <p className="text-xs">{translateText("Phone:")}{" "}{shop.phone}</p>}
                {shop?.gstNumber && <p className="mt-1 text-xs">{translateText("GSTIN:")}{" "}{shop.gstNumber}</p>}
              </div>
              <div className="space-y-1 border-b border-dashed border-gray-300 py-3 text-xs">
                <div className="flex justify-between gap-2"><span>{translateText("Receipt")}</span><strong>{receipt.billNumber}</strong></div>
                <div className="flex justify-between gap-2"><span>{translateText("Date")}</span><span>{new Date(receipt.createdAt).toLocaleString('en-IN')}</span></div>
                <div className="flex justify-between gap-2"><span>{translateText("Customer")}</span><span className="text-right">{receipt.customerName || translateText("Walk-in customer")}</span></div>
                {receipt.customerPhone && <div className="flex justify-between gap-2"><span>{translateText("Mobile")}</span><span>{receipt.customerPhone}</span></div>}
              </div>
              <div className="border-b border-dashed border-gray-300 py-3">
                <div className="mb-2 grid grid-cols-[1fr_auto_auto] gap-2 text-[11px] font-bold uppercase">
                  <span>{translateText("Item")}</span><span className="text-right">{translateText("Qty × Rate")}</span><span className="text-right">{translateText("Amount")}</span>
                </div>
                {receipt.items.map((item, index) => (
                  <div key={`${item.name}-${index}`} className="grid grid-cols-[1fr_auto_auto] gap-2 py-1 text-xs">
                    <span className="font-semibold">{item.name}</span>
                    <span className="text-right">{item.quantity} {translateText(item.unit)} × ₹{Number(item.price).toFixed(2)}</span>
                    <span className="text-right font-semibold">₹{Number(item.total).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-1 border-b-2 border-dashed border-gray-300 py-3 text-sm">
                <div className="flex justify-between"><span>{translateText("Subtotal")}</span><span>₹{Number(receipt.subtotal).toFixed(2)}</span></div>
                {Number(receipt.taxAmount) > 0 && <div className="flex justify-between"><span>{translateText("Tax")}</span><span>₹{Number(receipt.taxAmount).toFixed(2)}</span></div>}
                {Number(receipt.discountAmount) > 0 && <div className="flex justify-between"><span>{translateText("Discount")}</span><span>-₹{Number(receipt.discountAmount).toFixed(2)}</span></div>}
                <div className="flex justify-between pt-1 text-lg font-black"><span>{translateText("Grand Total")}</span><span>₹{Number(receipt.totalAmount).toFixed(2)}</span></div>
                <div className="flex justify-between text-xs"><span>{translateText("Payment")}</span><span className="capitalize">{receipt.paymentMethod}</span></div>
                <div className="flex justify-between text-xs"><span>{translateText("Paid")}</span><span>₹{Number(receipt.paidAmount).toFixed(2)}</span></div>
              </div>
              <p className="pt-3 text-center text-xs font-medium">{translateText("Thank you for shopping with us!")}</p>
              <p className="text-center text-[10px] text-gray-500">{translateText("Please visit again")}</p>
            </div>
            <div className="no-print mt-4 flex gap-2">
              <button type="button" onClick={printReceipt} className="btn-primary flex flex-1 items-center justify-center gap-2">
                <Printer className="h-4 w-4" />{translateText("Print Receipt")}</button>
              <button type="button" onClick={() => setReceipt(null)} className="btn-secondary">{translateText("Close")}</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
