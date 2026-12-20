import { useState, useEffect, useRef } from 'react';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import api from '@/shared/api/axios';
import toast from 'react-hot-toast';
import {
  Receipt, Search, Plus, Minus, Trash2, X, Printer,
  CreditCard, Banknote, Smartphone, SplitSquareVertical
} from 'lucide-react';
import {
  formatQuantity,
  getQuantityHint,
  getUnitConfig,
  normalizeForInput,
  normalizeQuantity
} from '@/shared/utils/unitUtils';

export default function Billing() {
  const { t } = useLanguage();
  const [items, setItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSearch, setShowSearch] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [splitPayment, setSplitPayment] = useState({ cash: '', upi: '', card: '' });
  const [discountPercent, setDiscountPercent] = useState(0);
  const [showCustomItem, setShowCustomItem] = useState(false);
  const [customItem, setCustomItem] = useState({ name: '', price: '', quantity: 1, unit: 'piece' });
  const [completedBill, setCompletedBill] = useState(null);
  const [loading, setLoading] = useState(false);
  const searchRef = useRef(null);
  const getMinQty = (unit) => getUnitConfig(unit).step;
  const getIncQty = (unit) => getUnitConfig(unit).increment;

  // Search products
  useEffect(() => {
    if (searchQuery.length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api.get('/products', { params: { search: searchQuery, limit: 10 } });
        setSearchResults(res.data.data);
        setShowSearch(true);
      } catch (err) { /* ignore */ }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Search customers
  useEffect(() => {
    if (customerSearch.length < 2) return;
    const timer = setTimeout(async () => {
      try {
        const res = await api.get('/customers', { params: { search: customerSearch, limit: 10 } });
        setCustomers(res.data.data);
      } catch (err) { /* ignore */ }
    }, 300);
    return () => clearTimeout(timer);
  }, [customerSearch]);

  useEffect(() => {
    if (paymentMethod !== 'split') {
      setSplitPayment({ cash: '', upi: '', card: '' });
    }
  }, [paymentMethod]);

  const addProduct = (product) => {
    const minQty = getMinQty(product.unit);
    const incQty = getIncQty(product.unit);
    const existing = items.find(i => i.product === product._id);
    if (existing) {
      const nextQty = normalizeQuantity(existing.quantity + incQty, existing.unit, minQty);
      if (nextQty > product.stock) {
        toast.error(translateText("Only {{quantity}} in stock", { quantity: product.stock }));
        return;
      }
      setItems(items.map(i =>
        i.product === product._id
          ? { ...i, quantity: nextQty, total: nextQty * i.price }
          : i
      ));
    } else {
      const initialQty = normalizeQuantity(incQty, product.unit, minQty);
      setItems([...items, {
        product: product._id,
        name: product.name,
        price: product.sellingPrice,
        mrp: product.mrp || product.sellingPrice,
        quantity: initialQty,
        unit: product.unit,
        tax: product.tax || 0,
        discount: product.discount || 0,
        total: product.sellingPrice * initialQty,
        maxStock: product.stock,
        isCustomItem: false
      }]);
    }
    setSearchQuery('');
    setShowSearch(false);
  };

  const addCustomItemToList = () => {
    if (!customItem.name || !customItem.price) {
      toast.error(translateText("Enter item name and price"));
      return;
    }
    const unit = customItem.unit || 'piece';
    const normalizedQty = normalizeQuantity(customItem.quantity, unit, getMinQty(unit));

    setItems([...items, {
      product: null,
      name: customItem.name,
      price: Number(customItem.price),
      quantity: normalizedQty,
      unit,
      tax: 0, discount: 0,
      total: Number(customItem.price) * normalizedQty,
      isCustomItem: true
    }]);
    setCustomItem({ name: '', price: '', quantity: 1, unit: 'piece' });
    setShowCustomItem(false);
  };

  const updateQuantity = (index, direction) => {
    setItems(items.map((item, i) => {
      if (i !== index) return item;
      const minQty = getMinQty(item.unit);
      const delta = direction === 'inc' ? getIncQty(item.unit) : -getIncQty(item.unit);
      const newQty = normalizeQuantity(item.quantity + delta, item.unit, minQty);
      if (!item.isCustomItem && newQty > item.maxStock) {
        toast.error(translateText("Only {{quantity}} in stock", { quantity: item.maxStock }));
        return item;
      }
      return { ...item, quantity: newQty, total: newQty * item.price };
    }));
  };

  const updateQuantityInput = (index, value) => {
    setItems(items.map((item, i) => {
      if (i !== index) return item;

      const minQty = getMinQty(item.unit);
      const normalized = normalizeQuantity(value, item.unit, minQty);
      if (normalized === null) return item;

      if (!item.isCustomItem && normalized > item.maxStock) {
        toast.error(translateText("Only {{quantity}} in stock", { quantity: item.maxStock }));
        return item;
      }

      return { ...item, quantity: normalized, total: normalized * item.price };
    }));
  };

  const removeItem = (index) => setItems(items.filter((_, i) => i !== index));

  // Calculations
  const subtotal = items.reduce((sum, i) => sum + i.total, 0);
  const taxAmount = items.reduce((sum, i) => sum + (i.total * i.tax / 100), 0);
  const discountAmount = subtotal * discountPercent / 100;
  const total = subtotal + taxAmount - discountAmount;

  const handleCreateBill = async () => {
    if (items.length === 0) { toast.error(t('add_item')); return; }
    setLoading(true);
    try {
      if (paymentMethod === 'credit' && !selectedCustomer) {
        toast.error(translateText("Please select customer for credit bill"));
        return;
      }

      let splitPayload;
      if (paymentMethod === 'split') {
        splitPayload = {
          cash: Number(splitPayment.cash || 0),
          upi: Number(splitPayment.upi || 0),
          card: Number(splitPayment.card || 0),
        };

        const splitTotal = splitPayload.cash + splitPayload.upi + splitPayload.card;
        if (splitTotal <= 0) {
          toast.error(translateText("Enter split payment amount"));
          return;
        }
        if (splitTotal > total) {
          toast.error(translateText("Split payment cannot exceed total"));
          return;
        }
        if (splitTotal < total && !selectedCustomer) {
          toast.error(translateText("Select customer if payment is partially due"));
          return;
        }
      }

      const payload = {
        items: items.map(i => ({
          product: i.product,
          name: i.name,
          quantity: Number(i.quantity),
          price: i.price,
          mrp: i.mrp,
          unit: i.unit,
          tax: i.tax,
          discount: i.discount,
          isCustomItem: i.isCustomItem
        })),
        customer: selectedCustomer?._id,
        customerName: selectedCustomer?.name,
        customerPhone: selectedCustomer?.phone,
        paymentMethod,
        discountPercent,
        isCredit: paymentMethod === 'credit' || (paymentMethod === 'split' && splitPayload && (splitPayload.cash + splitPayload.upi + splitPayload.card) < total),
        ...(paymentMethod === 'split' && { splitPayment: splitPayload })
      };

      const res = await api.post('/bills', payload);
      setCompletedBill(res.data.data);
      toast.success(translateText("Bill created! / बिल बना!"));
      // Reset
      setItems([]);
      setSelectedCustomer(null);
      setDiscountPercent(0);
      setPaymentMethod('cash');
      setSplitPayment({ cash: '', upi: '', card: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || translateText("Failed to create bill"));
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => window.print();

  const paymentMethods = [
    { key: 'cash', label: t('cash'), icon: Banknote },
    { key: 'upi', label: t('upi'), icon: Smartphone },
    { key: 'card', label: t('card'), icon: CreditCard },
    { key: 'split', label: t('split'), icon: SplitSquareVertical },
    { key: 'credit', label: t('credit'), icon: CreditCard },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold flex items-center gap-2 no-print">
        <Receipt className="h-6 w-6" /> {t('billing')}
      </h1>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Left: Item Entry */}
        <div className="lg:col-span-2 space-y-4 no-print">
          {/* Product Search */}
          <div className="relative">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  ref={searchRef}
                  type="text"
                  className="input-field pl-10"
                  placeholder={`${t('search')} product / barcode scan...`}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => searchResults.length > 0 && setShowSearch(true)}
                />
              </div>
              <button onClick={() => setShowCustomItem(true)} className="btn-secondary text-sm whitespace-nowrap">
                + {t('custom_item')}
              </button>
            </div>

            {/* Search dropdown */}
            {showSearch && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border rounded-lg shadow-lg z-10 max-h-60 overflow-y-auto">
                {searchResults.map(p => (
                  <button
                    key={p._id}
                    onClick={() => addProduct(p)}
                    className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 flex justify-between items-center border-b last:border-0"
                  >
                    <div>
                      <p className="font-medium text-sm">{p.name}</p>
                      <p className="text-xs text-gray-400">{p.barcode || p.sku || ''} · {formatQuantity(p.stock, p.unit)} {translateText(p.unit)}</p>
                    </div>
                    <span className="font-semibold text-green-600">₹{p.sellingPrice}/{translateText(p.unit)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Custom Item Modal */}
          {showCustomItem && (
            <div className="card border-2 border-dashed border-primary-300">
              <h3 className="font-medium mb-2">{t('custom_item')}</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input type="text" className="input-field" placeholder={translateText("Item name")}
                  value={customItem.name} onChange={(e) => setCustomItem({ ...customItem, name: e.target.value })} />
                <input type="number" className="input-field" placeholder={translateText("Price")} min="0"
                  value={customItem.price} onChange={(e) => setCustomItem({ ...customItem, price: e.target.value })} />
                <input
                  type="number"
                  className="input-field"
                  placeholder={translateText("Qty")}
                  min={getMinQty(customItem.unit)}
                  step={getUnitConfig(customItem.unit).step}
                  value={customItem.quantity}
                  onChange={(e) => setCustomItem({ ...customItem, quantity: e.target.value })}
                  onBlur={(e) =>
                    setCustomItem({
                      ...customItem,
                      quantity: normalizeForInput(e.target.value, customItem.unit, getMinQty(customItem.unit))
                    })
                  }
                />
                <select
                  className="input-field"
                  value={customItem.unit}
                  onChange={(e) =>
                    setCustomItem((prev) => ({
                      ...prev,
                      unit: e.target.value,
                      quantity: normalizeForInput(prev.quantity, e.target.value, getMinQty(e.target.value)) || getMinQty(e.target.value)
                    }))
                  }
                >
                  {['piece', 'kg', 'g', 'litre', 'ml', 'pack', 'dozen', 'box', 'meter'].map((unit) => (
                    <option key={unit} value={unit}>{translateText(unit)}</option>
                  ))}
                </select>
              </div>
              <p className="text-xs text-gray-500 mt-2">{translateText(getQuantityHint(customItem.unit))}</p>
              <div className="flex gap-2 mt-2">
                <button onClick={addCustomItemToList} className="btn-primary text-sm">{t('add')}</button>
                <button onClick={() => setShowCustomItem(false)} className="btn-secondary text-sm">{t('cancel')}</button>
              </div>
            </div>
          )}

          {/* Items List */}
          <div className="card">
            {items.length === 0 ? (
              <p className="text-center py-8 text-gray-400">{t('add_item')}...</p>
            ) : (
              <div className="space-y-3">
                {items.map((item, index) => (
                  <div key={index} className="flex items-center justify-between gap-2 py-2 border-b last:border-0">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{item.name}</p>
                      <p className="text-xs text-gray-400">
                        ₹{item.price}/{translateText(item.unit)} × {formatQuantity(item.quantity, item.unit)} {translateText(item.unit)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => updateQuantity(index, 'dec')}
                        className="p-1 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200">
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <input
                        type="number"
                        className="w-20 text-center input-field py-1 text-sm"
                        min={getMinQty(item.unit)}
                        step={getUnitConfig(item.unit).step}
                        value={item.quantity}
                        onChange={(e) => updateQuantityInput(index, e.target.value)}
                        onBlur={(e) =>
                          updateQuantityInput(
                            index,
                            normalizeForInput(e.target.value, item.unit, getMinQty(item.unit))
                          )
                        }
                      />
                      <button onClick={() => updateQuantity(index, 'inc')}
                        className="p-1 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200">
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="font-semibold text-sm w-20 text-right">₹{item.total.toFixed(2)}</p>
                    <button onClick={() => removeItem(index)}
                      className="p-1 text-red-500 hover:bg-red-50 rounded-lg">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Bill Summary */}
        <div className="space-y-4">
          {/* Customer */}
          <div className="card no-print">
            <label className="text-sm font-medium mb-2 block">{t('customers')}</label>
            {selectedCustomer ? (
              <div className="flex items-center justify-between bg-primary-50 dark:bg-primary-900/20 p-2 rounded-lg">
                <div>
                  <p className="font-medium text-sm">{selectedCustomer.name}</p>
                  <p className="text-xs text-gray-500">{selectedCustomer.phone}</p>
                  {selectedCustomer.totalCredit > 0 && (
                    <p className="text-xs text-red-500">{t('outstanding')}: ₹{selectedCustomer.totalCredit}</p>
                  )}
                </div>
                <button onClick={() => setSelectedCustomer(null)} className="p-1 hover:bg-gray-200 rounded">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div>
                <input type="text" className="input-field" placeholder={translateText("Search customer...")}
                  value={customerSearch} onChange={(e) => setCustomerSearch(e.target.value)} />
                {customers.length > 0 && customerSearch.length >= 2 && (
                  <div className="mt-1 border rounded-lg max-h-40 overflow-y-auto">
                    {customers.map(c => (
                      <button key={c._id} onClick={() => { setSelectedCustomer(c); setCustomerSearch(''); setCustomers([]); }}
                        className="w-full text-left px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm">
                        {c.name} - {c.phone}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Payment Method */}
          <div className="card no-print">
            <label className="text-sm font-medium mb-2 block">{t('payment_method')}</label>
            <div className="grid grid-cols-2 gap-2">
              {paymentMethods.map(({ key, label, icon: Icon }) => (
                <button key={key}
                  onClick={() => setPaymentMethod(key)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border-2 transition-colors
                    ${paymentMethod === key
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700'
                      : 'border-gray-200 dark:border-gray-600 hover:border-gray-300'
                    }`}
                >
                  <Icon className="h-4 w-4" /> {label}
                </button>
              ))}
            </div>

            {paymentMethod === 'split' && (
              <div className="mt-3 space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-xs text-gray-500">{t('cash')}</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="input-field py-2"
                      value={splitPayment.cash}
                      onChange={(e) => setSplitPayment({ ...splitPayment, cash: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">{t('upi')}</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="input-field py-2"
                      value={splitPayment.upi}
                      onChange={(e) => setSplitPayment({ ...splitPayment, upi: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">{t('card')}</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="input-field py-2"
                      value={splitPayment.card}
                      onChange={(e) => setSplitPayment({ ...splitPayment, card: e.target.value })}
                    />
                  </div>
                </div>
                <div className="text-xs text-gray-500 flex justify-between">
                  <span>{translateText("Entered: ₹")}{(
                      Number(splitPayment.cash || 0) +
                      Number(splitPayment.upi || 0) +
                      Number(splitPayment.card || 0)
                    ).toFixed(2)}
                  </span>
                  <span>{translateText("Due: ₹")}{Math.max(
                      0,
                      total -
                      (Number(splitPayment.cash || 0) + Number(splitPayment.upi || 0) + Number(splitPayment.card || 0))
                    ).toFixed(2)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Bill Summary */}
          <div className="card" id="bill-summary">
            <h3 className="font-semibold mb-3">{t('bill_number')}</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>{t('subtotal')}</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              {taxAmount > 0 && (
                <div className="flex justify-between text-gray-500">
                  <span>{t('tax')}</span>
                  <span>+₹{taxAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between items-center no-print">
                <span>{t('discount')}</span>
                <div className="flex items-center gap-1">
                  <input type="number" className="w-16 text-right input-field py-1 text-sm" min="0" max="100"
                    value={discountPercent} onChange={(e) => setDiscountPercent(Number(e.target.value))} />
                  <span>%</span>
                </div>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>{t('discount')}</span>
                  <span>-₹{discountAmount.toFixed(2)}</span>
                </div>
              )}
              <hr />
              <div className="flex justify-between text-lg font-bold">
                <span>{t('total')}</span>
                <span>₹{total.toFixed(2)}</span>
              </div>
              {paymentMethod === 'credit' && (
                <p className="text-red-500 text-xs font-medium">{t('credit')} - {t('due')}: ₹{total.toFixed(2)}</p>
              )}
            </div>

            <button
              onClick={handleCreateBill}
              disabled={loading || items.length === 0}
              className="btn-success w-full mt-4 text-lg py-3 no-print"
            >
              {loading ? t('loading') : `${t('save')} & ${t('print_bill')}`}
            </button>
          </div>

          {/* Completed Bill */}
          {completedBill && (
            <div className="card border-2 border-green-300">
              <div className="text-center">
                <p className="text-green-600 font-bold text-lg">{translateText("✅ Bill Created!")}</p>
                <p className="text-sm text-gray-500">{completedBill.billNumber}</p>
                <p className="text-2xl font-bold mt-2">₹{completedBill.totalAmount?.toFixed(2)}</p>
                <button onClick={handlePrint} className="btn-primary mt-3 flex items-center gap-2 mx-auto">
                  <Printer className="h-4 w-4" /> {t('print_bill')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
