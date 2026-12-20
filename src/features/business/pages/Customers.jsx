import { useState, useEffect } from 'react';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import { useAuth } from '@/shared/contexts/AuthContext';
import api from '@/shared/api/axios';
import toast from 'react-hot-toast';
import { Users, Plus, Search, Edit2, Trash2, X, ShoppingBag } from 'lucide-react';

export default function Customers() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [showHistory, setShowHistory] = useState(null);
  const [history, setHistory] = useState({ purchases: [], credits: { payments: [], creditBills: [] } });

  const emptyForm = { name: '', phone: '', address: '', notes: '', creditLimit: 5000 };
  const [form, setForm] = useState(emptyForm);

  useEffect(() => { fetchCustomers(); }, []);

  const fetchCustomers = async () => {
    try {
      const res = await api.get('/customers', { params: { search, limit: 100 } });
      setCustomers(res.data.data);
    } catch (err) {
      toast.error(translateText("Failed to load customers"));
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setLoading(true);
    fetchCustomers();
  };

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({
      name: c.name,
      phone: c.phone,
      address: c.address || '',
      notes: c.notes || '',
      creditLimit: c.creditLimit || 5000
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/customers/${editing._id}`, form);
        toast.success(translateText("Customer updated"));
      } else {
        await api.post('/customers', form);
        toast.success(translateText("Customer added"));
      }
      setShowModal(false);
      fetchCustomers();
    } catch (err) {
      toast.error(err.response?.data?.message || translateText("Failed"));
    }
  };

  const handleDelete = async (id) => {
    if (!confirm(t('are_you_sure'))) return;
    try {
      await api.delete(`/customers/${id}`);
      toast.success(translateText("Deleted"));
      fetchCustomers();
    } catch (err) {
      toast.error(translateText("Failed"));
    }
  };

  const viewHistory = async (customer) => {
    setShowHistory(customer);
    try {
      const [purchases, credits] = await Promise.all([
        api.get(`/customers/${customer._id}/purchases`),
        api.get(`/customers/${customer._id}/credits`)
      ]);
      setHistory({
        purchases: purchases.data.data || [],
        credits: credits.data.data || { payments: [], creditBills: [] }
      });
    } catch (err) {
      toast.error(translateText("Failed to load history"));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Users className="h-6 w-6" /> {t('customers')}
        </h1>
        {user?.role !== 'admin' && (
          <button onClick={openAdd} className="btn-primary flex items-center gap-2">
            <Plus className="h-4 w-4" /> {t('add_customer')}
          </button>
        )}
      </div>

      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            className="input-field pl-10"
            placeholder={`${t('search')} name, phone...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button type="submit" className="btn-primary">{t('search')}</button>
      </form>

      <div className="card overflow-x-auto">
        {loading ? (
          <LoadingIndicator size="small" className="py-6" />
        ) : customers.length === 0 ? (
          <p className="text-center py-8 text-gray-400">{t('no_data')}</p>
        ) : (
          <table className="w-full min-w-[600px]">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                <th className="table-header">{t('name')}</th>
                <th className="table-header">{t('phone')}</th>
                <th className="table-header">{t('outstanding')}</th>
                <th className="table-header">{t('total_purchases')}</th>
                <th className="table-header">{user?.role === 'admin' ? translateText("History") : t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {customers.map(c => (
                <tr key={c._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                  <td className="table-cell font-medium">{c.name}</td>
                  <td className="table-cell">{c.phone}</td>
                  <td className="table-cell">
                    <span className={c.totalCredit > 0 ? "text-red-600 font-semibold" : "text-green-600"}>{translateText("Rs")}{(c.totalCredit || 0).toLocaleString('en-IN')}
                    </span>
                  </td>
                  <td className="table-cell">{translateText("Rs")}{" "}{(c.totalPurchases || 0).toLocaleString('en-IN')}</td>
                  <td className="table-cell">
                    <div className="flex gap-1">
                      <button
                        onClick={() => viewHistory(c)}
                        title={translateText("History")}
                        className="p-1.5 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/20 text-purple-600"
                      >
                        <ShoppingBag className="h-4 w-4" />
                      </button>
                      {user?.role !== 'admin' && (
                        <>
                          <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600">
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button onClick={() => handleDelete(c._id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-600">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">{editing ? t('edit') : t('add_customer')}</h2>
              <button onClick={() => setShowModal(false)}><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="text-sm font-medium">{t('name')} *</label>
                <input
                  type="text"
                  className="input-field"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">{t('phone')} *</label>
                <input
                  type="tel"
                  className="input-field"
                  required
                  maxLength={10}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">{t('address')}</label>
                <input
                  type="text"
                  className="input-field"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">{t('credit_limit')}</label>
                <input
                  type="number"
                  className="input-field"
                  min="0"
                  value={form.creditLimit}
                  onChange={(e) => setForm({ ...form, creditLimit: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">{t('notes')}</label>
                <textarea
                  className="input-field"
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
              <div className="flex gap-3">
                <button type="submit" className="btn-primary flex-1">{editing ? t('update') : t('add')}</button>
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">{t('cancel')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showHistory && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-lg max-h-[80vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">{showHistory.name}</h2>
              <button onClick={() => setShowHistory(null)}><X className="h-5 w-5" /></button>
            </div>

            <h3 className="text-sm font-semibold text-gray-500 mb-2">{t('purchase_history')}</h3>
            <div className="space-y-2 mb-4">
              {history.purchases.length > 0 ? history.purchases.map(b => (
                <div key={b._id} className="flex justify-between items-center py-2 border-b">
                  <div>
                    <p className="text-sm font-medium">{b.billNumber}</p>
                    <p className="text-xs text-gray-400">{new Date(b.createdAt).toLocaleDateString('en-IN')}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{translateText("Rs")}{" "}{b.totalAmount}</p>
                    <span className={`badge ${b.isCredit ? 'badge-red' : 'badge-green'}`}>
                      {b.isCredit ? t('credit') : t('paid')}
                    </span>
                  </div>
                </div>
              )) : <p className="text-gray-400 text-center">{t('no_data')}</p>}
            </div>

            <h3 className="text-sm font-semibold text-gray-500 mb-2">{t('payment_history')}</h3>
            <div className="space-y-2 mb-4">
              {history.credits?.payments?.length > 0 ? history.credits.payments.map(p => (
                <div key={p._id} className="flex justify-between items-center py-2 border-b">
                  <div>
                    <p className="text-sm font-medium">
                      {translateText((p.method || 'cash').replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()))}
                      {' - '}
                      {translateText((p.type || '').replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()))}
                    </p>
                    <p className="text-xs text-gray-400">{new Date(p.createdAt).toLocaleDateString('en-IN')}</p>
                  </div>
                  <p className={`font-semibold ${p.type === 'refund' ? 'text-red-600' : 'text-green-600'}`}>
                    {p.type === 'refund' ? '-' : '+'}{translateText("Rs")}{" "}{p.amount}
                  </p>
                </div>
              )) : <p className="text-gray-400 text-center">{t('no_data')}</p>}
            </div>

            <h3 className="text-sm font-semibold text-gray-500 mb-2">{t('credit')} {t('bills')}</h3>
            <div className="space-y-2">
              {history.credits?.creditBills?.length > 0 ? history.credits.creditBills.map(b => (
                <div key={b._id} className="flex justify-between items-center py-2 border-b">
                  <div>
                    <p className="text-sm font-medium">{b.billNumber}</p>
                    <p className="text-xs text-gray-400">{new Date(b.createdAt).toLocaleDateString('en-IN')}</p>
                  </div>
                  <p className="font-semibold text-red-600">{translateText("Due Rs")}{" "}{b.dueAmount}</p>
                </div>
              )) : <p className="text-gray-400 text-center">{t('no_data')}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
