import { useEffect, useState } from 'react';
import api from '@/shared/api/axios';
import toast from 'react-hot-toast';
import { Plus, Search, ShieldBan, ShieldCheck, UserCog, Users, X } from 'lucide-react';
import { translateText, useLanguage } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';

export default function ShopUsers() {
  const { t } = useLanguage();
  const [users, setUsers] = useState([]);
  const [team, setTeam] = useState([]);
  const [tab, setTab] = useState('customers');
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [teamLoading, setTeamLoading] = useState(false);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    password: '',
    accountType: 'staff',
    permissions: ['billing', 'inventory', 'customers', 'products']
  });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await api.get('/requirements/shop/users', { params: { search, status } });
      setUsers(response.data.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || translateText("Failed to load shop users"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchUsers, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [search, status]);

  useEffect(() => {
    if (tab === 'team') fetchTeam();
  }, [tab]);

  const fetchTeam = async () => {
    setTeamLoading(true);
    try {
      const response = await api.get('/auth/shop-team');
      setTeam(response.data.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || translateText("Failed to load shop team"));
    } finally {
      setTeamLoading(false);
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!form.name || form.phone.length !== 10 || form.password.length < 6) {
      toast.error(translateText("Enter a name, valid 10-digit phone number, and a password of at least 6 characters"));
      return;
    }
    setCreating(true);
    try {
      await api.post('/auth/create-account', {
        name: form.name,
        phone: form.phone,
        password: form.password,
        accountType: form.accountType,
        permissions: form.accountType === 'supplier'
          ? ['inventory', 'products']
          : form.permissions
      });
      toast.success(form.accountType === 'supplier'
        ? translateText("Supplier account created")
        : translateText("Shop staff account created"));
      setShowCreate(false);
      setForm({
        name: '',
        phone: '',
        password: '',
        accountType: 'staff',
        permissions: ['billing', 'inventory', 'customers', 'products']
      });
      await fetchTeam();
    } catch (error) {
      toast.error(error.response?.data?.message || translateText("Failed to create team account"));
    } finally {
      setCreating(false);
    }
  };

  const togglePermission = (permission) => {
    setForm((current) => ({
      ...current,
      permissions: current.permissions.includes(permission)
        ? current.permissions.filter((item) => item !== permission)
        : [...current.permissions, permission]
    }));
  };

  const toggleBlocked = async (customer) => {
    const blocked = !customer.blockedForShop;
    if (!window.confirm(translateText(
      blocked ? 'Block {{name}} for this shop?' : 'Unblock {{name}} for this shop?',
      { name: customer.name }
    ))) return;
    setUpdatingId(customer._id);
    try {
      await api.patch(`/requirements/shop/users/${customer._id}/block`, { blocked });
      toast.success(blocked ? translateText("Customer blocked for this shop") : translateText("Customer unblocked"));
      await fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.message || translateText("Failed to update customer access"));
    } finally {
      setUpdatingId('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold"><Users className="h-6 w-6" />{" "}{t('shop_users')}</h1>
          <p className="mt-1 text-sm text-gray-500">{translateText("Manage shop customers and isolated staff or supplier accounts.")}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setTab('team');
            setShowCreate(true);
          }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />{t('create_team_account')}
        </button>
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={() => setTab('customers')} className={`rounded-lg px-4 py-2 text-sm font-medium ${tab === 'customers' ? 'bg-primary-600 text-white' : 'bg-gray-100 dark:bg-gray-800'}`}>
          {t('shop_customers')}
        </button>
        <button type="button" onClick={() => setTab('team')} className={`rounded-lg px-4 py-2 text-sm font-medium ${tab === 'team' ? 'bg-primary-600 text-white' : 'bg-gray-100 dark:bg-gray-800'}`}>
          {t('staff_and_suppliers')}
        </button>
      </div>

      {tab === 'customers' ? (
        <>
          <div className="card flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input className="input-field pl-10" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={translateText("Search customer name or phone")} />
        </div>
        <select className="input-field sm:w-44" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="all">{translateText("All customers")}</option>
          <option value="active">{translateText("Allowed")}</option>
          <option value="blocked">{translateText("Blocked for this shop")}</option>
        </select>
      </div>

      <div className="card overflow-x-auto p-0">
        {loading ? (
          <LoadingIndicator size="medium" className="min-h-40" />
        ) : users.length ? (
          <table className="w-full min-w-[620px]">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="table-header">{translateText("Customer")}</th>
                <th className="table-header">{translateText("Account")}</th>
                <th className="table-header">{translateText("Shop access")}</th>
                <th className="table-header">{translateText("Action")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {users.map((customer) => (
                <tr key={customer._id}>
                  <td className="table-cell">
                    <p className="font-medium">{customer.name}</p>
                    <p className="text-xs text-gray-500">{customer.phone}{customer.email ? ` · ${customer.email}` : ''}</p>
                  </td>
                  <td className="table-cell">
                    <span className={`badge ${customer.isActive ? 'badge-green' : 'badge-red'}`}>
                      {customer.isActive ? translateText("Active") : translateText("Platform blocked")}
                    </span>
                  </td>
                  <td className="table-cell">
                    <span className={`badge ${customer.blockedForShop ? 'badge-red' : 'badge-green'}`}>
                      {customer.blockedForShop ? translateText("Blocked for this shop") : translateText("Allowed")}
                    </span>
                  </td>
                  <td className="table-cell">
                    <button
                      type="button"
                      disabled={updatingId === customer._id || !customer.isActive}
                      onClick={() => toggleBlocked(customer)}
                      className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium disabled:opacity-50 ${customer.blockedForShop ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-300' : 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300'}`}
                    >
                      {customer.blockedForShop ? <ShieldCheck className="h-4 w-4" /> : <ShieldBan className="h-4 w-4" />}
                      {customer.blockedForShop ? translateText("Unblock") : translateText("Block")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="py-10 text-center text-sm text-gray-500">{translateText("No customers found. Customers appear here after sending a request to your shop.")}</p>
        )}
      </div>
        </>
      ) : (
        <div className="card overflow-x-auto p-0">
          {teamLoading ? (
            <LoadingIndicator size="medium" className="min-h-40" />
          ) : team.length ? (
            <table className="w-full min-w-[620px]">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr>
                  <th className="table-header">{t('name')}</th>
                  <th className="table-header">{t('phone')}</th>
                  <th className="table-header">{t('role')}</th>
                  <th className="table-header">{t('permissions')}</th>
                  <th className="table-header">{t('status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {team.map((member) => (
                  <tr key={member._id}>
                    <td className="table-cell font-medium">{member.name}</td>
                    <td className="table-cell">{member.phone}</td>
                    <td className="table-cell">
                      <span className="badge badge-green">
                        {member.supplierProfile ? t('supplier') : t('staff')}
                      </span>
                    </td>
                    <td className="table-cell text-xs">
                      {member.supplierProfile
                        ? translateText("Inventory and products")
                        : member.permissions?.join(', ') || translateText("No permissions")}
                    </td>
                    <td className="table-cell">
                      <span className={`badge ${member.isActive ? 'badge-green' : 'badge-red'}`}>
                        {member.isActive ? t('active') : t('blocked')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="py-10 text-center text-sm text-gray-500">{t('no_team_accounts')}</p>
          )}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card max-h-[90vh] w-full max-w-lg overflow-y-auto">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold"><UserCog className="h-5 w-5" />{t('create_team_account')}</h2>
              <button type="button" onClick={() => setShowCreate(false)} className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-800" aria-label={t('close')}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium">{t('name')}</label>
                <input className="input-field" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">{t('phone')}</label>
                <input className="input-field" type="tel" inputMode="numeric" maxLength={10} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value.replace(/\D/g, '').slice(0, 10) })} required />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">{t('password')}</label>
                <input className="input-field" type="password" minLength={6} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">{t('account_type')}</label>
                <select className="input-field" value={form.accountType} onChange={(event) => setForm({ ...form, accountType: event.target.value })}>
                  <option value="staff">{t('staff')}</option>
                  <option value="supplier">{t('supplier')}</option>
                </select>
              </div>
              {form.accountType === 'staff' && (
                <div>
                  <label className="mb-2 block text-sm font-medium">{t('permissions')}</label>
                  <div className="grid grid-cols-2 gap-2">
                    {['billing', 'inventory', 'customers', 'products'].map((permission) => (
                      <label key={permission} className="flex items-center gap-2 rounded-lg border p-2 text-sm">
                        <input type="checkbox" checked={form.permissions.includes(permission)} onChange={() => togglePermission(permission)} />
                        {t(permission)}
                      </label>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">{t('cancel')}</button>
                <button type="submit" disabled={creating} className="btn-primary">{creating ? t('loading') : t('create')}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
