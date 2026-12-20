import { useState, useEffect } from 'react';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import api from '@/shared/api/axios';
import toast from 'react-hot-toast';
import { BarChart3, Download } from 'lucide-react';

export default function Reports() {
  const { t } = useLanguage();
  const [tab, setTab] = useState('sales');
  const [salesData, setSalesData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [paymentData, setPaymentData] = useState([]);
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [groupBy, setGroupBy] = useState('day');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchSalesReport();
  }, [groupBy]);

  const fetchSalesReport = async () => {
    setLoading(true);
    try {
      const params = { groupBy, ...dateRange };
      const res = await api.get('/reports/sales', { params });
      setSalesData(res.data.data || []);
    } catch (err) {
      toast.error(translateText("Failed"));
    } finally {
      setLoading(false);
    }
  };

  const fetchCategorySales = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports/category-sales', { params: dateRange });
      setCategoryData(res.data.data || []);
    } catch (err) {
      toast.error(translateText("Failed"));
    } finally {
      setLoading(false);
    }
  };

  const fetchPaymentReport = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports/payments', { params: dateRange });
      setPaymentData(res.data.data || []);
    } catch (err) {
      toast.error(translateText("Failed"));
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (newTab) => {
    setTab(newTab);
    if (newTab === 'category' && categoryData.length === 0) fetchCategorySales();
    if (newTab === 'payments' && paymentData.length === 0) fetchPaymentReport();
  };

  const applyFilters = () => {
    if (tab === 'sales') fetchSalesReport();
    if (tab === 'category') fetchCategorySales();
    if (tab === 'payments') fetchPaymentReport();
  };

  const exportCSV = (rows, filename) => {
    if (!rows.length) return;
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(','),
      ...rows.map(row => headers.map(h => JSON.stringify(row[h] ?? '')).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.csv`;
    a.click();
  };

  const maxSale = Math.max(...salesData.map(s => s.totalSales || 0), 1);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <BarChart3 className="h-6 w-6" /> {t('reports')}
      </h1>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="date"
          className="input-field w-auto"
          value={dateRange.startDate}
          onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
        />
        <span className="text-gray-400">{translateText("to")}</span>
        <input
          type="date"
          className="input-field w-auto"
          value={dateRange.endDate}
          onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
        />
        <button onClick={applyFilters} className="btn-primary text-sm">{t('filter')}</button>
      </div>

      <div className="flex gap-2 border-b pb-2">
        {[
          { key: 'sales', label: 'Sales Report' },
          { key: 'category', label: 'Category Sales' },
          { key: 'payments', label: 'Payment Breakdown' },
        ].map(tb => (
          <button
            key={tb.key}
            onClick={() => handleTabChange(tb.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === tb.key ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700' : 'text-gray-500 hover:bg-gray-100'}`}
          >
            {translateText(tb.label)}
          </button>
        ))}
      </div>

      {tab === 'sales' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              {['day', 'week', 'month'].map(g => (
                <button
                  key={g}
                  onClick={() => setGroupBy(g)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${groupBy === g ? 'bg-primary-600 text-white' : 'bg-gray-100 dark:bg-gray-700'}`}
                >
                  {g.charAt(0).toUpperCase() + g.slice(1)}
                </button>
              ))}
            </div>
            <button onClick={() => exportCSV(salesData, 'sales-report')} className="btn-secondary text-sm flex items-center gap-1">
              <Download className="h-3.5 w-3.5" /> {t('export_csv')}
            </button>
          </div>

          {loading ? (
            <LoadingIndicator size="small" className="py-6" />
          ) : (
            <div className="card">
              {salesData.length > 0 ? (
                <div className="space-y-3">
                  {salesData.map((s, i) => (
                    <div key={i} className="flex items-center gap-4">
                      <span className="text-xs text-gray-500 w-24 flex-shrink-0">{s._id}</span>
                      <div className="flex-1">
                        <div
                          className="h-8 bg-primary-500 rounded-r-lg flex items-center justify-end pr-2 text-white text-xs font-medium"
                          style={{ width: `${Math.max(((s.totalSales || 0) / maxSale) * 100, 10)}%` }}
                        >{translateText("Rs")}{(s.totalSales || 0).toLocaleString('en-IN')}
                        </div>
                      </div>
                      <span className="text-xs text-gray-400 w-16 text-right">{s.totalBills}{" "}{translateText("bills")}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center py-8 text-gray-400">{t('no_data')}</p>
              )}
            </div>
          )}

          {salesData.length > 0 && (
            <div className="card overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700/50">
                  <tr>
                    <th className="table-header">{t('date_range')}</th>
                    <th className="table-header">{t('total')}</th>
                    <th className="table-header">{t('bills')}</th>
                    <th className="table-header">{translateText("Avg Bill")}</th>
                    <th className="table-header">{t('cash')}</th>
                    <th className="table-header">{t('upi')}</th>
                    <th className="table-header">{t('credit')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {salesData.map((s, i) => (
                    <tr key={i}>
                      <td className="table-cell font-medium">{s._id}</td>
                      <td className="table-cell font-bold">{translateText("Rs")}{" "}{(s.totalSales || 0).toLocaleString('en-IN')}</td>
                      <td className="table-cell">{s.totalBills}</td>
                      <td className="table-cell">{translateText("Rs")}{" "}{Math.round(s.avgBillValue || 0)}</td>
                      <td className="table-cell text-green-600">{translateText("Rs")}{" "}{(s.cashSales || 0).toLocaleString('en-IN')}</td>
                      <td className="table-cell text-blue-600">{translateText("Rs")}{" "}{(s.upiSales || 0).toLocaleString('en-IN')}</td>
                      <td className="table-cell text-red-600">{translateText("Rs")}{" "}{(s.creditSales || 0).toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'category' && (
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-semibold">{t('category')}{" "}{translateText("Sales")}</h3>
            <button onClick={() => exportCSV(categoryData, 'category-sales')} className="btn-secondary text-sm flex items-center gap-1">
              <Download className="h-3.5 w-3.5" /> {t('export_csv')}
            </button>
          </div>
          {loading ? (
            <LoadingIndicator size="small" className="py-6" />
          ) : categoryData.length > 0 ? (
            <div className="space-y-3">
              {categoryData.map((c, i) => {
                const catMax = Math.max(...categoryData.map(x => x.totalSales || 0), 1);
                return (
                  <div key={i} className="flex items-center gap-4">
                    <span className="text-sm w-32 truncate">{c._id || translateText("Uncategorized")}</span>
                    <div className="flex-1">
                      <div
                        className="h-7 bg-kirana-orange rounded-r-lg flex items-center justify-end pr-2 text-white text-xs"
                        style={{ width: `${Math.max(((c.totalSales || 0) / catMax) * 100, 10)}%` }}
                      >{translateText("Rs")}{(c.totalSales || 0).toLocaleString('en-IN')}
                      </div>
                    </div>
                    <span className="text-xs text-gray-400">{c.totalQuantity}{" "}{translateText("items")}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-center py-8 text-gray-400">{t('no_data')}</p>
          )}
        </div>
      )}

      {tab === 'payments' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => exportCSV(paymentData.map(p => ({
                type: p._id?.type,
                method: p._id?.method,
                total: p.total,
                count: p.count
              })), 'payment-breakdown')}
              className="btn-secondary text-sm flex items-center gap-1"
            >
              <Download className="h-3.5 w-3.5" /> {t('export_csv')}
            </button>
          </div>

          <div className="card overflow-x-auto">
            {loading ? (
              <LoadingIndicator size="small" className="py-6" />
            ) : paymentData.length > 0 ? (
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700/50">
                  <tr>
                    <th className="table-header">{translateText("Type")}</th>
                    <th className="table-header">{t('payment_method')}</th>
                    <th className="table-header">{t('amount')}</th>
                    <th className="table-header">{translateText("Transactions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {paymentData.map((p, i) => (
                    <tr key={i}>
                      <td className="table-cell">{p._id?.type || '-'}</td>
                      <td className="table-cell">{p._id?.method || '-'}</td>
                      <td className="table-cell font-semibold">{translateText("Rs")}{" "}{(p.total || 0).toLocaleString('en-IN')}</td>
                      <td className="table-cell">{p.count || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-center py-8 text-gray-400">{t('no_data')}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
