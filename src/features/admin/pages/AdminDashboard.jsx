import { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import { getAdminActivities, getAdminStats } from '@/features/admin/services/adminService';
import {
  LayoutDashboard, Users, Store, Calendar, UserPlus, Activity,
  ShieldCheck, ShieldBan, TrendingUp, Clock
} from 'lucide-react';

export default function AdminDashboard() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const recentAppointmentsRef = useRef(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, actRes] = await Promise.all([
        getAdminStats(),
        getAdminActivities()
      ]);
      setStats(statsRes.data.data);
      setActivities(actRes.data.data);
    } catch {
      setError("Unable to load the admin dashboard. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadDashboard(); }, []);

  if (loading) return <LoadingIndicator variant="page" size="large" className="h-64" />;

  if (error) return (
    <div className="card flex flex-col items-center gap-3 py-12 text-center">
      <p className="text-red-600">{translateText(error)}</p>
      <button type="button" className="btn-primary" onClick={loadDashboard}>{translateText("Retry")}</button>
    </div>
  );

  const statCards = [
    { label: 'Total Business Owners', value: stats?.totalShopOwners || 0, icon: Users, color: 'text-blue-600 bg-blue-100 dark:bg-blue-900', to: '/manage-owners' },
    { label: 'Active', value: stats?.activeShopOwners || 0, icon: ShieldCheck, color: 'text-green-600 bg-green-100 dark:bg-green-900', to: '/manage-owners?status=active' },
    { label: 'Blocked', value: stats?.blockedShopOwners || 0, icon: ShieldBan, color: 'text-red-600 bg-red-100 dark:bg-red-900', to: '/manage-owners?status=blocked' },
    { label: 'Total Customers', value: stats?.totalCustomers || 0, icon: UserPlus, color: 'text-purple-600 bg-purple-100 dark:bg-purple-900', to: '/manage-users' },
    { label: 'Total Shops', value: stats?.totalShops || 0, icon: Store, color: 'text-orange-600 bg-orange-100 dark:bg-orange-900', to: '/manage-owners' },
    { label: 'Total Appointments', value: stats?.totalAppointments || 0, icon: Calendar, color: 'text-teal-600 bg-teal-100 dark:bg-teal-900', target: 'recent-appointments' },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <LayoutDashboard className="h-6 w-6" /> {t('dashboard')}{translateText("— Admin Panel")}</h1>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((card) => (
          <button
            key={card.label}
            type="button"
            className="card p-4 flex flex-col items-center text-center gap-2 cursor-pointer hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-600 transition-shadow"
            onClick={() => {
              if (card.to) {
                navigate(card.to);
              } else {
                recentAppointmentsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }}
          >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${card.color}`}>
              <card.icon className="h-5 w-5" />
            </div>
            <p className="text-2xl font-bold">{card.value}</p>
            <p className="text-xs text-gray-500">{translateText(card.label)}</p>
          </button>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button onClick={() => navigate('/manage-owners')}
          className="card p-5 flex items-center gap-4 hover:shadow-md transition-shadow text-left">
          <div className="w-12 h-12 rounded-xl bg-primary-100 dark:bg-primary-900 flex items-center justify-center">
            <Users className="h-6 w-6 text-primary-600" />
          </div>
          <div>
            <p className="font-semibold">{translateText("Manage Business Owners")}</p>
            <p className="text-sm text-gray-500">{translateText("Create, block, or delete shop owners")}</p>
          </div>
        </button>
        <button onClick={() => navigate('/manage-categories')}
          className="card p-5 flex items-center gap-4 hover:shadow-md transition-shadow text-left">
          <div className="w-12 h-12 rounded-xl bg-orange-100 dark:bg-orange-900 flex items-center justify-center">
            <Store className="h-6 w-6 text-orange-600" />
          </div>
          <div>
            <p className="font-semibold">{translateText("Manage Categories")}</p>
            <p className="text-sm text-gray-500">{translateText("Add or edit business categories")}</p>
          </div>
        </button>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Registrations */}
        <div className="card">
          <h2 className="font-semibold text-lg flex items-center gap-2 mb-4">
            <TrendingUp className="h-5 w-5" />{translateText("Recent Registrations")}</h2>
          {activities?.recentRegistrations?.length > 0 ? (
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {activities.recentRegistrations.slice(0, 10).map((u, i) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700 last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center text-green-700 dark:text-green-300 text-sm font-bold">
                      {u.name?.charAt(0)?.toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{u.name}</p>
                      <p className="text-xs text-gray-400">{u.shop?.name || translateText("No shop")}</p>
                    </div>
                  </div>
                  <span className="text-xs text-gray-400">{new Date(u.createdAt).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400 text-center py-4">{translateText("No recent registrations")}</p>
          )}
        </div>

        {/* Recent Appointments */}
        <div className="card" id="recent-appointments" ref={recentAppointmentsRef}>
          <h2 className="font-semibold text-lg flex items-center gap-2 mb-4">
            <Calendar className="h-5 w-5" />{translateText("Recent Appointments")}</h2>
          {activities?.recentAppointments?.length > 0 ? (
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {activities.recentAppointments.slice(0, 10).map((apt, i) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700 last:border-0">
                  <div>
                    <p className="text-sm font-medium">{apt.service}</p>
                    <p className="text-xs text-gray-400">{apt.shop?.name} • {apt.customer?.name}</p>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      apt.status === 'confirmed' ? 'bg-green-100 text-green-700' :
                      apt.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                      apt.status === 'completed' ? 'bg-blue-100 text-blue-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {translateText(apt.status)}
                    </span>
                    <p className="text-xs text-gray-400 mt-0.5">{new Date(apt.date).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400 text-center py-4">{translateText("No recent appointments")}</p>
          )}
        </div>
      </div>

      {/* Recent Logins */}
      <div className="card">
        <h2 className="font-semibold text-lg flex items-center gap-2 mb-4">
          <Clock className="h-5 w-5" />{translateText("Recent Shop Owner Logins")}</h2>
        {activities?.recentLogins?.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {activities.recentLogins.slice(0, 9).map((u, i) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center text-blue-700 dark:text-blue-300 text-sm font-bold">
                  {u.name?.charAt(0)?.toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-medium">{u.name}</p>
                  <p className="text-xs text-gray-400">
                    {u.lastLogin ? new Date(u.lastLogin).toLocaleString() : translateText("Never")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-400 text-center py-4">{translateText("No login activity yet")}</p>
        )}
      </div>
    </div>
  );
}
