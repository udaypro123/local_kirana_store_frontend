import { useState, useEffect } from 'react';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import api from '@/shared/api/axios';
import toast from 'react-hot-toast';
import { Truck, Plus, Search, Edit2, Trash2, X, IndianRupee, History } from 'lucide-react';

export default function Suppliers() {
  const { t } = useLanguage();
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);

  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [supplierPayments, setSupplierPayments] = useState([]);
  const [paymentModal, setPaymentModal] = useState(false);
  const [paymentForm, setPaymentForm] = useState({ amount: '', method: 'cash', reference: '', notes: '' });

  const emptyForm = {
    name: '',
    phone: '',
    email: '',
    address: '',
    gstNumber: '',
    totalOutstanding: 0
  };
  const [form, setForm] = useState(emptyForm);

  useEffect(() => { fetchSuppliers(); }, []);

  const fetchSuppliers = async () => {
    try {
      const res = await api.get('/suppliers', { params: { search } });
      setSuppliers(res.data.data || []);
    } catch (err) {
      toast.error(translateText("Failed to load suppliers"));
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setLoading(true);
    fetchSuppliers();
  };

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (supplier) => {
    setEditing(supplier);
    setForm({
      name: supplier.name || '',
      phone: supplier.phone || '',
      email: supplier.email || '',
      address: supplier.address || '',
      gstNumber: supplier.gstNumber || '',
      totalOutstanding: supplier.totalOutstanding || 0
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, totalOutstanding: Number(form.totalOutstanding || 0) };
      if (editing) {
        await api.put(`/suppliers/${editing._id}`, payload);
        toast.success(translateText("Supplier updated"));
      } else {
        await api.post('/suppliers', payload);
        toast.success(translateText("Supplier added"));
      }
      setShowModal(false);
      fetchSuppliers();
    } catch (err) {
      toast.error(err.response?.data?.message || translateText("Failed"));
    }
  };

  const handleDelete = async (id) => {
    if (!confirm(t('are_you_sure'))) return;
    try {
      await api.delete(`/suppliers/${id}`);
      toast.success(translateText("Deleted"));
      fetchSuppliers();
    } catch (err) {
      toast.error(translateText("Failed"));
    }
  };

  const openHistory = async (supplier) => {
    setSelectedSupplier(supplier);
    try {
      const res = await api.get(`/suppliers/${supplier._id}/payments`);
      setSupplierPayments(res.data.data || []);
    } catch (err) {
      toast.error(translateText("Failed to load payment history"));
    }
  };

  const handleSupplierPayment = async (e) => {
    e.preventDefault();
    if (!selectedSupplier) return;
    try {
      const amount = Number(paymentForm.amount);
      const payload = {
        supplier: selectedSupplier._id,
        amount,
        method: paymentForm.method,
        reference: paymentForm.reference,
        notes: paymentForm.notes
      };
      await api.post('/payments/supplier', payload);
      toast.success(translateText("Payment recorded"));
      setPaymentModal(false);
      setPaymentForm({ amount: '', method: 'cash', reference: '', notes: '' });
      const updatedSupplier = {
        ...selectedSupplier,
        totalOutstanding: Math.max(0, Number(selectedSupplier.totalOutstanding || 0) - amount)
      };
      await openHistory(updatedSupplier);
      fetchSuppliers();
    } catch (err) {
      toast.error(err.response?.data?.message || translateText("Failed"));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Truck className="h-6 w-6" /> {t('suppliers')}
        </h1>
        <button onClick={openAdd} className="btn-primary flex items-center gap-2">
          <Plus className="h-4 w-4" /> {t('add_supplier')}
        </button>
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
        ) : suppliers.length === 0 ? (
          <p className="text-center py-8 text-gray-400">{t('no_data')}</p>
        ) : (
          <table className="w-full min-w-[700px]">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                <th className="table-header">{t('name')}</th>
                <th className="table-header">{t('phone')}</th>
                <th className="table-header">{translateText("Email")}</th>
                <th className="table-header">{t('outstanding')}</th>
                <th className="table-header">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {suppliers.map(s => (
                <tr key={s._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                  <td className="table-cell font-medium">{s.name}</td>
                  <td className="table-cell">{s.phone || '-'}</td>
                  <td className="table-cell">{s.email || '-'}</td>
                  <td className="table-cell">
                    <span className={s.totalOutstanding > 0 ? "text-red-600 font-semibold" : "text-green-600"}>{translateText("Rs")}{(s.totalOutstanding || 0).toLocaleString('en-IN')}
                    </span>
                  </td>
                  <td className="table-cell">
                    <div className="flex gap-1">
                      <button
                        onClick={() => openHistory(s)}
                        className="p-1.5 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/20 text-purple-600"
                        title={translateText("Payment History")}
                      >
                        <History className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => openEdit(s)}
                        className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(s._id)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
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
              <h2 className="text-lg font-semibold">{editing ? t('edit') : t('add_supplier')}</h2>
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
                <label className="text-sm font-medium">{t('phone')}</label>
                <input
                  type="tel"
                  className="input-field"
                  maxLength={10}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">{translateText("Email")}</label>
                <input
                  type="email"
                  className="input-field"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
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
                <label className="text-sm font-medium">{t('gst_number')}</label>
                <input
                  type="text"
                  className="input-field"
                  value={form.gstNumber}
                  onChange={(e) => setForm({ ...form, gstNumber: e.target.value.toUpperCase() })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">{t('outstanding')}</label>
                <input
                  type="number"
                  className="input-field"
                  min="0"
                  step="0.01"
                  value={form.totalOutstanding}
                  onChange={(e) => setForm({ ...form, totalOutstanding: e.target.value })}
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

      {selectedSupplier && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-lg max-h-[80vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">{selectedSupplier.name}{" "}{translateText("- Payment History")}</h2>
              <button onClick={() => setSelectedSupplier(null)}><X className="h-5 w-5" /></button>
            </div>

            <div className="flex items-center justify-between bg-gray-50 dark:bg-gray-700/40 rounded-lg p-3 mb-4">
              <div className="flex items-center gap-2">
                <IndianRupee className="h-4 w-4 text-red-600" />
                <span className="text-sm">{t('outstanding')}</span>
              </div>
              <span className="font-semibold text-red-600">{translateText("Rs")}{(selectedSupplier.totalOutstanding || 0).toLocaleString('en-IN')}
              </span>
            </div>

            <button
              onClick={() => setPaymentModal(true)}
              className="btn-success text-sm mb-4"
            >
              {t('record_payment')}
            </button>

            <div className="space-y-2">
              {supplierPayments.length > 0 ? supplierPayments.map(p => (
                <div key={p._id} className="flex justify-between items-center py-2 border-b">
                  <div>
                    <p className="text-sm font-medium">
                      {translateText((p.method || 'cash').replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()))}
                      {' - '}
                      {translateText((p.type || '').replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()))}
                    </p>
                    <p className="text-xs text-gray-400">{new Date(p.createdAt).toLocaleDateString('en-IN')}</p>
                  </div>
                  <p className={`font-semibold ${p.type === 'paid' ? 'text-red-600' : 'text-green-600'}`}>
                    {p.type === 'paid' ? '-' : '+'}{translateText("Rs")}{" "}{p.amount}
                  </p>
                </div>
              )) : <p className="text-gray-400 text-center">{t('no_data')}</p>}
            </div>
          </div>
        </div>
      )}

      {paymentModal && selectedSupplier && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-sm p-6">
            <h2 className="text-lg font-semibold mb-1">{t('record_payment')}</h2>
            <p className="text-sm text-gray-500 mb-4">
              {selectedSupplier.name} - {t('outstanding')}{translateText(": Rs")}{" "}{selectedSupplier.totalOutstanding}
            </p>
            <form onSubmit={handleSupplierPayment} className="space-y-3">
              <div>
                <label className="text-sm font-medium">{t('amount')} *</label>
                <input
                  type="number"
                  className="input-field"
                  required
                  min="0.01"
                  step="0.01"
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">{t('payment_method')}</label>
                <select
                  className="input-field"
                  value={paymentForm.method}
                  onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}
                >
                  <option value="cash">{t('cash')}</option>
                  <option value="upi">{t('upi')}</option>
                  <option value="card">{t('card')}</option>
                  <option value="bank_transfer">{translateText("Bank Transfer")}</option>
                  <option value="other">{translateText("Other")}</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">{translateText("Reference")}</label>
                <input
                  type="text"
                  className="input-field"
                  value={paymentForm.reference}
                  onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">{t('notes')}</label>
                <input
                  type="text"
                  className="input-field"
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                />
              </div>
              <div className="flex gap-3">
                <button type="submit" className="btn-success flex-1">{t('confirm')}</button>
                <button type="button" onClick={() => setPaymentModal(false)} className="btn-secondary flex-1">{t('cancel')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
