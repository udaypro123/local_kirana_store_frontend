import { useEffect, useState } from 'react';
import api from '@/shared/api/axios';
import toast from 'react-hot-toast';
import { Search, ShieldBan, ShieldCheck, Users } from 'lucide-react';
import { translateText } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';

export default function ShopUsers() {
  const [users, setUsers] = useState([]);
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
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold"><Users className="h-6 w-6" />{" "}{translateText("Shop Customers")}</h1>
        <p className="mt-1 text-sm text-gray-500">{translateText("Review customers who have sent requests and manage access to your shop.")}</p>
      </div>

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
    </div>
  );
}
