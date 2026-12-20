import { useState, useEffect } from 'react';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import api from '@/shared/api/axios';
import toast from 'react-hot-toast';
import { CreditCard, IndianRupee, AlertTriangle, Clock, CheckCircle } from 'lucide-react';

export default function Udhaar() {
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showPayment, setShowPayment] = useState(null); // customer object
  const [paymentForm, setPaymentForm] = useState({ amount: '', method: 'cash', notes: '' });

  useEffect(() => { fetchCreditOverview(); }, []);

  const fetchCreditOverview = async () => {
    try {
      const res = await api.get('/payments/credit-overview');
      setData(res.data.data);
    } catch (err) { toast.error(translateText("Failed to load credit data")); }
    finally { setLoading(false); }
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    if (!showPayment) return;
    try {
      const res = await api.post('/payments/credit', {
        customer: showPayment._id,
        amount: Number(paymentForm.amount),
        method: paymentForm.method,
        notes: paymentForm.notes
      });
      toast.success(translateText(res.data.message));
      setShowPayment(null);
      setPaymentForm({ amount: '', method: 'cash', notes: '' });
      fetchCreditOverview();
    } catch (err) {
      toast.error(err.response?.data?.message || translateText("Failed"));
    }
  };

  if (loading) return <LoadingIndicator variant="page" size="large" className="h-64" />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <CreditCard className="h-6 w-6" /> {t('udhaar')}
      </h1>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="stat-card">
          <IndianRupee className="h-8 w-8 text-red-500 mb-2" />
          <p className="text-2xl font-bold text-red-600">
            ₹{(data?.totalOutstanding || 0).toLocaleString('en-IN')}
          </p>
          <p className="text-sm text-gray-500">{t('total_credit')}</p>
        </div>
        <div className="stat-card">
          <p className="text-2xl font-bold">{data?.totalCustomersWithCredit || 0}</p>
          <p className="text-sm text-gray-500">{t('customers')}</p>
        </div>
        <div className="stat-card">
          <AlertTriangle className="h-8 w-8 text-yellow-500 mb-2" />
          <p className="text-2xl font-bold text-yellow-600">{data?.overdueBills?.length || 0}</p>
          <p className="text-sm text-gray-500">{t('overdue')}{" "}{translateText("(30+ days)")}</p>
        </div>
      </div>

      {/* Customer Credit List */}
      <div className="card">
        <h2 className="text-lg font-semibold mb-4">{t('customers')} - {t('outstanding')}</h2>
        {data?.customers?.length > 0 ? (
          <div className="space-y-3">
            {data.customers.map(c => (
              <div key={c._id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/30 rounded-lg">
                <div>
                  <p className="font-medium">{c.name}</p>
                  <p className="text-sm text-gray-500">{c.phone}</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-lg font-bold text-red-600">₹{c.totalCredit.toLocaleString('en-IN')}</p>
                  </div>
                  <button
                    onClick={() => { setShowPayment(c); setPaymentForm({ amount: '', method: 'cash', notes: '' }); }}
                    className="btn-success text-sm py-1.5"
                  >
                    {t('record_payment')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-2" />
            <p className="text-gray-500">{translateText("No pending credits! / कोई उधार बकाया नहीं!")}</p>
          </div>
        )}
      </div>

      {/* Overdue Bills */}
      {data?.overdueBills?.length > 0 && (
        <div className="card">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Clock className="h-5 w-5 text-red-500" /> {t('overdue')} {t('bills')}
          </h2>
          <div className="space-y-2">
            {data.overdueBills.map(b => (
              <div key={b._id} className="flex justify-between items-center py-2 border-b last:border-0">
                <div>
                  <p className="font-medium text-sm">{b.customer?.name || translateText("Unknown")}</p>
                  <p className="text-xs text-gray-400">{b.billNumber} · {new Date(b.createdAt).toLocaleDateString('en-IN')}</p>
                </div>
                <p className="font-bold text-red-600">₹{b.dueAmount}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPayment && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-sm p-6">
            <h2 className="text-lg font-semibold mb-1">{t('record_payment')}</h2>
            <p className="text-sm text-gray-500 mb-4">
              {showPayment.name} · {t('outstanding')}: <span className="text-red-600 font-bold">₹{showPayment.totalCredit}</span>
            </p>
            <form onSubmit={handlePayment} className="space-y-3">
              <div>
                <label className="text-sm font-medium">{t('amount')} *</label>
                <input type="number" className="input-field" required min="1" max={showPayment.totalCredit}
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })} />
              </div>
              <div>
                <label className="text-sm font-medium">{t('payment_method')}</label>
                <select className="input-field" value={paymentForm.method}
                  onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}>
                  <option value="cash">{t('cash')}</option>
                  <option value="upi">{t('upi')}</option>
                  <option value="card">{t('card')}</option>
                  <option value="bank_transfer">{translateText("Bank Transfer")}</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">{t('notes')}</label>
                <input type="text" className="input-field" value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })} />
              </div>
              <div className="flex gap-3">
                <button type="submit" className="btn-success flex-1">{t('confirm')}</button>
                <button type="button" onClick={() => setShowPayment(null)} className="btn-secondary flex-1">{t('cancel')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
