import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CreditCard,
  IndianRupee,
  Package,
  Plus,
  Receipt,
  RefreshCw,
  ShoppingCart,
  TrendingUp
} from 'lucide-react';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import api from '@/shared/api/axios';
import './Dashboard.css';

const formatCurrency = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN')}`;

export default function Dashboard() {
  const { user } = useAuth();
  const { t, lang } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/reports/dashboard');
      setData(res.data.data);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
      setError(err.response?.data?.message || "Dashboard data could not be loaded. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (lang === 'hi') {
      if (hour < 12) return 'सुप्रभात';
      if (hour < 17) return 'नमस्ते';
      return 'शुभ संध्या';
    }
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, [lang]);

  const todayLabel = new Date().toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const stats = [
    {
      label: t('today_sale'),
      value: formatCurrency(data?.todaySale?.amount),
      sub: `${data?.todaySale?.billCount || 0} ${t('bills')}`,
      icon: IndianRupee
    },
    {
      label: t('weekly_sale'),
      value: formatCurrency(data?.weeklySale?.amount),
      sub: `${data?.weeklySale?.billCount || 0} ${t('bills')}`,
      icon: TrendingUp
    },
    {
      label: t('monthly_sale'),
      value: formatCurrency(data?.monthlySale?.amount),
      sub: `${data?.monthlySale?.billCount || 0} ${t('bills')}`,
      icon: ShoppingCart
    },
    {
      label: t('total_credit'),
      value: formatCurrency(data?.creditOutstanding?.amount),
      sub: `${data?.creditOutstanding?.customers || 0} ${t('customers')}`,
      icon: CreditCard
    }
  ];

  const topProducts = (data?.topProducts || []).slice(0, 6);
  const maxUnitsSold = Math.max(1, ...topProducts.map((product) => Number(product.totalSold) || 0));
  const profit = data?.profitEstimation;
  const canAccess = (permission) => user?.role !== 'staff' || user.permissions?.includes(permission);

  if (loading && !data) {
    return <LoadingIndicator variant="page" size="large" className="dashboard-loading" />;
  }

  return (
    <div className="dashboard-page">
      <section className="dashboard-welcome">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="dashboard-kicker">{todayLabel}</span>
            <span className="inline-flex items-center rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700 dark:border-teal-800 dark:bg-teal-950/30 dark:text-teal-300">
                {user?.role === 'staff' ? t('shop_staff_portal') : t('shopkeeper_portal')}
            </span>
          </div>
          <h1>{greeting}, {user?.name?.split(' ')[0] || t('dashboard')} <span aria-hidden="true">☁️</span></h1>
          <p>{translateText("Here's what's happening at your store today.")}</p>
        </div>
        <div className="dashboard-actions">
          <button
            type="button"
            onClick={fetchDashboard}
            className="dashboard-icon-button"
            aria-label={translateText("Refresh dashboard")}
            disabled={loading}
          >
            <RefreshCw size={17} className={loading ? "dashboard-refreshing" : ''} />
          </button>
          {canAccess('billing') && (
            <Link to="/billing" className="dashboard-create-button">
              <Plus size={17} />
              <span>{translateText("New bill")}</span>
            </Link>
          )}
        </div>
      </section>

      {error && (
        <div className="dashboard-error" role="alert">
          <span>{translateText(error)}</span>
          <button type="button" onClick={fetchDashboard}>{translateText("Try again")}</button>
        </div>
      )}

      <section className="dashboard-stat-grid" aria-label={translateText("Sales summary")}>
        {stats.map(({ label, value, sub, icon: Icon }, index) => (
          <article className={`dashboard-stat-card dashboard-stat-card-${index + 1}`} key={label}>
            <div className="dashboard-stat-top">
              <span className="dashboard-stat-icon"><Icon size={19} /></span>
              <span className="dashboard-stat-period">{index === 0 ? translateText("Today") : index === 1 ? '7 days' : index === 2 ? '30 days' : 'Open'}</span>
            </div>
            <p className="dashboard-stat-value">{value}</p>
            <div className="dashboard-stat-bottom">
              <span>{label}</span>
              <span className="dashboard-stat-sub">{sub}</span>
            </div>
          </article>
        ))}
      </section>

      <section className="dashboard-content-grid">
        <article className="dashboard-panel dashboard-sales-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="dashboard-panel-kicker">{translateText("PRODUCT PERFORMANCE")}</span>
              <h2>{t('top_selling')}</h2>
            </div>
            {canAccess('reports') && (
              <Link to="/reports" className="dashboard-panel-link">{translateText("Reports")}<ArrowRight size={15} />
              </Link>
            )}
          </div>

          {topProducts.length > 0 ? (
            <div className="dashboard-chart" role="img" aria-label={translateText("Units sold for top-selling products")}>
              <div className="dashboard-chart-grid" aria-hidden="true">
                <span /><span /><span /><span />
              </div>
              <div className="dashboard-chart-bars">
                {topProducts.map((product, index) => {
                  const units = Number(product.totalSold) || 0;
                  const barHeight = Math.max(7, (units / maxUnitsSold) * 100);
                  return (
                    <div className="dashboard-chart-column" key={product._id || `${product.name}-${index}`}>
                      <span className="dashboard-chart-value">{units}</span>
                      <div className="dashboard-chart-bar-track">
                        <span className="dashboard-chart-bar" style={{ height: `${barHeight}%` }} />
                      </div>
                      <span className="dashboard-chart-label" title={product.name}>{product.name}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="dashboard-empty-state">
              <span><BarChart3 size={22} /></span>
              <p>{t('no_data')}</p>
            </div>
          )}

          <div className="dashboard-product-list">
            {topProducts.slice(0, 4).map((product, index) => (
              <div className="dashboard-product-row" key={product._id || `${product.name}-row-${index}`}>
                <span className="dashboard-product-rank">{String(index + 1).padStart(2, '0')}</span>
                <span className="dashboard-product-name">{product.name}</span>
                <span className="dashboard-product-sold">{product.totalSold} {t('pieces')}</span>
                <span className="dashboard-product-price">{formatCurrency(product.sellingPrice)}</span>
              </div>
            ))}
          </div>
        </article>

        <div className="dashboard-side-column">
          <article className="dashboard-panel dashboard-stock-panel">
            <div className="dashboard-panel-heading">
              <div>
                <span className="dashboard-panel-kicker">{translateText("INVENTORY CHECK")}</span>
                <h2><AlertTriangle size={19} /> {t('low_stock')}</h2>
              </div>
              {canAccess('inventory') && (
                <Link to="/inventory" className="dashboard-round-link" aria-label={translateText("Open inventory")}>
                  <ArrowUpRight size={17} />
                </Link>
              )}
            </div>

            <div className="dashboard-stock-list">
              {data?.lowStockAlerts?.length > 0 ? data.lowStockAlerts.slice(0, 5).map((product) => (
                <div className="dashboard-stock-row" key={product._id}>
                  <span className="dashboard-stock-product-icon"><Package size={16} /></span>
                  <span className="dashboard-stock-name">{product.name}</span>
                  <span className={`dashboard-stock-quantity${product.stock === 0 ? ' is-empty' : ''}`}>
                    {product.stock} {translateText(product.unit)}
                  </span>
                </div>
              )) : (
                <div className="dashboard-stock-empty">
                  <span><Package size={18} /></span>
                  <p>{t('no_data')}</p>
                </div>
              )}
            </div>
          </article>

          <article className="dashboard-panel dashboard-shortcuts-panel">
            <div className="dashboard-panel-heading">
              <div>
                <span className="dashboard-panel-kicker">{translateText("QUICK ACCESS")}</span>
                <h2>{translateText("Store shortcuts")}</h2>
              </div>
            </div>
            {canAccess('billing') && (
              <Link to="/billing" className="dashboard-shortcut">
                <span className="dashboard-shortcut-icon"><Receipt size={17} /></span>
                <span><strong>{translateText("Create a bill")}</strong><small>{translateText("Record a customer sale")}</small></span>
                <ArrowUpRight size={16} />
              </Link>
            )}
            {canAccess('products') && (
              <Link to="/products?action=add" className="dashboard-shortcut">
                <span className="dashboard-shortcut-icon"><Package size={17} /></span>
                <span><strong>{translateText("Add a product")}</strong><small>{translateText("Update your catalog")}</small></span>
                <ArrowUpRight size={16} />
              </Link>
            )}
          </article>
        </div>
      </section>

      {profit && canAccess('reports') && (
        <section className="dashboard-panel dashboard-profit-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="dashboard-panel-kicker">{translateText("MONTHLY SUMMARY")}</span>
              <h2>{t('profit')} · {t('monthly_sale')}</h2>
            </div>
            {profit.profit >= 0
              ? <ArrowUpRight className="dashboard-profit-direction" size={20} />
              : <ArrowDownRight className="dashboard-profit-direction" size={20} />}
          </div>
          <div className="dashboard-profit-grid">
            <div><span>{translateText("Revenue")}</span><strong>{formatCurrency(profit.revenue)}</strong></div>
            <div><span>{translateText("Cost")}</span><strong>{formatCurrency(profit.cost)}</strong></div>
            <div><span>{t('profit')}</span><strong>{formatCurrency(profit.profit)}</strong></div>
          </div>
        </section>
      )}
    </div>
  );
}
