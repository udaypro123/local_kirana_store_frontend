import { useState, useEffect } from 'react';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import api from '@/shared/api/axios';
import toast from 'react-hot-toast';
import { Warehouse, Plus, Minus, RotateCcw, Package, AlertTriangle, Clock } from 'lucide-react';
import { formatQuantity, getQuantityHint, getUnitConfig, normalizeForInput } from '@/shared/utils/unitUtils';

export default function Inventory() {
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview'); // overview, history
  const [history, setHistory] = useState([]);
  const [showAction, setShowAction] = useState(null); // { type: 'add'|'reduce'|'adjust', product }
  const [actionForm, setActionForm] = useState({ quantity: '', reason: '', purchasePrice: '' });

  useEffect(() => { fetchInventory(); }, []);

  const fetchInventory = async () => {
    try {
      const res = await api.get('/inventory');
      setData(res.data.data);
    } catch (err) { toast.error(translateText("Failed")); }
    finally { setLoading(false); }
  };

  const fetchHistory = async () => {
    try {
      const res = await api.get('/inventory/history', { params: { limit: 100 } });
      setHistory(res.data.data);
    } catch (err) { toast.error(translateText("Failed")); }
  };

  const handleTabChange = (newTab) => {
    setTab(newTab);
    if (newTab === 'history' && history.length === 0) fetchHistory();
  };

  const handleStockAction = async (e) => {
    e.preventDefault();
    if (!showAction) return;
    try {
      const { type, product } = showAction;
      const endpoint = type === 'add' ? '/inventory/add' : type === 'reduce' ? '/inventory/reduce' : '/inventory/adjust';
      const payload = {
        productId: product._id,
        reason: actionForm.reason,
        ...(type === 'adjust'
          ? { newQuantity: Number(actionForm.quantity) }
          : { quantity: Number(actionForm.quantity) }
        ),
        ...(type === 'add' && actionForm.purchasePrice && { purchasePrice: Number(actionForm.purchasePrice) })
      };

      const res = await api.post(endpoint, payload);
      toast.success(translateText(res.data.message));
      setShowAction(null);
      setActionForm({ quantity: '', reason: '', purchasePrice: '' });
      fetchInventory();
    } catch (err) {
      toast.error(err.response?.data?.message || translateText("Failed"));
    }
  };

  const typeColors = {
    sale: 'badge-blue', purchase: 'badge-green', manual_add: 'badge-green',
    manual_reduce: 'badge-red', adjustment: 'badge-yellow', return: 'badge-purple', damage: 'badge-red'
  };
  const activeUnit = showAction?.product?.unit || 'piece';
  const activeUnitConfig = getUnitConfig(activeUnit);
  const activeMinQty = showAction?.type === 'adjust' ? 0 : activeUnitConfig.step;

  if (loading) return <LoadingIndicator variant="page" size="large" className="h-64" />;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <Warehouse className="h-6 w-6" /> {t('inventory')}
      </h1>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="stat-card">
          <Package className="h-6 w-6 text-blue-500 mb-1" />
          <p className="text-2xl font-bold">{data?.totalProducts || 0}</p>
          <p className="text-xs text-gray-500">{t('total_products')}</p>
        </div>
        <div className="stat-card">
          <AlertTriangle className="h-6 w-6 text-yellow-500 mb-1" />
          <p className="text-2xl font-bold text-yellow-600">{data?.lowStockCount || 0}</p>
          <p className="text-xs text-gray-500">{t('low_stock')}</p>
        </div>
        <div className="stat-card">
          <p className="text-2xl font-bold text-red-600">{data?.outOfStockCount || 0}</p>
          <p className="text-xs text-gray-500">{t('out_of_stock')}</p>
        </div>
        <div className="stat-card">
          <Clock className="h-6 w-6 text-orange-500 mb-1" />
          <p className="text-2xl font-bold text-orange-600">{data?.expiringSoonCount || 0}</p>
          <p className="text-xs text-gray-500">{t('expiring_soon')}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b pb-2">
        {['overview', 'history'].map(tb => (
          <button key={tb} onClick={() => handleTabChange(tb)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors
              ${tab === tb ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700' : 'text-gray-500 hover:bg-gray-100'}`}>
            {tb === 'overview' ? t('inventory') : t('stock_history')}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Low Stock */}
          <div className="card">
            <h3 className="font-semibold mb-3 text-yellow-600 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" /> {t('low_stock')}
            </h3>
            {data?.lowStock?.length > 0 ? data.lowStock.map(p => (
              <div key={p._id} className="flex justify-between items-center py-2 border-b last:border-0">
                <span className="text-sm">{p.name}</span>
                <div className="flex items-center gap-2">
                  <span className="badge badge-yellow">{formatQuantity(p.stock, p.unit)} {translateText(p.unit)}</span>
                  <button onClick={() => setShowAction({ type: 'add', product: p })}
                    className="p-1 text-green-600 hover:bg-green-50 rounded">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )) : <p className="text-sm text-gray-400">{t('no_data')}</p>}
          </div>

          {/* Out of Stock */}
          <div className="card">
            <h3 className="font-semibold mb-3 text-red-600">{t('out_of_stock')}</h3>
            {data?.outOfStock?.length > 0 ? data.outOfStock.map(p => (
              <div key={p._id} className="flex justify-between items-center py-2 border-b last:border-0">
                <span className="text-sm">{p.name}</span>
                <button onClick={() => setShowAction({ type: 'add', product: p })}
                  className="btn-success text-xs py-1 px-2">{t('add_stock')}</button>
              </div>
            )) : <p className="text-sm text-gray-400">{t('no_data')}</p>}
          </div>

          {/* Expiring Soon */}
          <div className="card">
            <h3 className="font-semibold mb-3 text-orange-600 flex items-center gap-2">
              <Clock className="h-4 w-4" /> {t('expiring_soon')}
            </h3>
            {data?.expiringSoon?.length > 0 ? data.expiringSoon.map(p => (
              <div key={p._id} className="flex justify-between items-center py-2 border-b last:border-0">
                <span className="text-sm">{p.name}</span>
                <span className="text-xs text-orange-600">
                  {new Date(p.expiryDate).toLocaleDateString('en-IN')}
                </span>
              </div>
            )) : <p className="text-sm text-gray-400">{t('no_data')}</p>}
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[600px]">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                <th className="table-header">{translateText("Product")}</th>
                <th className="table-header">{translateText("Type")}</th>
                <th className="table-header">{translateText("Change")}</th>
                <th className="table-header">{translateText("New Stock")}</th>
                <th className="table-header">{translateText("Date")}</th>
                <th className="table-header">{translateText("Reason")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {history.map(h => (
                <tr key={h._id}>
                  <td className="table-cell font-medium">{h.product?.name || translateText("Deleted")}</td>
                  <td className="table-cell">
                    <span className={`badge ${typeColors[h.type] || 'badge-blue'}`}>{translateText(
                      (h.type || '').replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
                    )}</span>
                  </td>
                  <td className="table-cell">
                    <span className={h.quantityChanged >= 0 ? "text-green-600" : "text-red-600"}>
                      {h.quantityChanged >= 0 ? '+' : ''}{formatQuantity(h.quantityChanged, h.product?.unit || 'piece')}
                    </span>
                  </td>
                  <td className="table-cell">{formatQuantity(h.newStock, h.product?.unit || 'piece')}</td>
                  <td className="table-cell text-xs">{new Date(h.createdAt).toLocaleString('en-IN')}</td>
                  <td className="table-cell text-xs text-gray-400">{h.reason || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {history.length === 0 && <p className="text-center py-8 text-gray-400">{t('no_data')}</p>}
        </div>
      )}

      {/* Stock Action Modal */}
      {showAction && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-sm p-6">
            <h2 className="text-lg font-semibold mb-1">
              {showAction.type === 'add' ? t('add_stock') : showAction.type === 'reduce' ? t('reduce_stock') : t('adjust_stock')}
            </h2>
            <p className="text-sm text-gray-500 mb-4">{showAction.product.name}</p>
            <form onSubmit={handleStockAction} className="space-y-3">
              <div>
                <label className="text-sm font-medium">
                  {showAction.type === 'adjust' ? translateText("New Quantity") : t('quantity')} *
                </label>
                <input
                  type="number"
                  className="input-field"
                  required
                  min={activeMinQty}
                  step={activeUnitConfig.step}
                  value={actionForm.quantity}
                  onChange={(e) => setActionForm({ ...actionForm, quantity: e.target.value })}
                  onBlur={(e) =>
                    setActionForm({
                      ...actionForm,
                      quantity: normalizeForInput(e.target.value, activeUnit, activeMinQty)
                    })
                  }
                />
                <p className="text-xs text-gray-500 mt-1">{translateText("Unit:")} {translateText(activeUnit)} · {translateText(getQuantityHint(activeUnit))}
                </p>
              </div>
              {showAction.type === 'add' && (
                <div>
                  <label className="text-sm font-medium">{t('purchase_price')}</label>
                  <input type="number" className="input-field" min="0" step="0.01"
                    value={actionForm.purchasePrice} onChange={(e) => setActionForm({ ...actionForm, purchasePrice: e.target.value })} />
                </div>
              )}
              <div>
                <label className="text-sm font-medium">{translateText("Reason")}</label>
                <input type="text" className="input-field" value={actionForm.reason}
                  onChange={(e) => setActionForm({ ...actionForm, reason: e.target.value })} />
              </div>
              <div className="flex gap-3">
                <button type="submit" className="btn-primary flex-1">{t('confirm')}</button>
                <button type="button" onClick={() => setShowAction(null)} className="btn-secondary flex-1">{t('cancel')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
