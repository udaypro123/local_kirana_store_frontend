import { useEffect, useState } from 'react';
import { useAuth } from '@/shared/contexts/AuthContext';
import {
  getUserDetails,
  listUsers,
  setUserBlocked
} from '@/features/admin/services/adminService';
import toast from 'react-hot-toast';
import { CalendarDays, Eye, Mail, MapPin, Phone, Search, ShieldBan, ShieldCheck, Store, X } from 'lucide-react';
import { translateText } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';

export default function ManageUsers() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [detail, setDetail] = useState(null);
  const [updatingId, setUpdatingId] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await listUsers({ search, status, page, limit: 50 }, controller.signal);
        setUsers(response.data.data || []);
        setPagination(response.data.pagination || null);
      } catch (error) {
        if (error.code !== 'ERR_CANCELED') toast.error(error.response?.data?.message || translateText("Failed to load users"));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, search ? 250 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, status, page]);

  const openDetails = async (id) => {
    try {
      const response = await getUserDetails(id);
      setDetail(response.data.data);
    } catch (error) {
      toast.error(error.response?.data?.message || translateText("Failed to load user details"));
    }
  };

  const toggleBlocked = async (target) => {
    if (target._id === currentUser?._id) {
      toast.error(translateText("You cannot block your own account"));
      return;
    }
    const blocked = target.isActive;
    if (!window.confirm(translateText(blocked ? 'Block {{name}}?' : 'Unblock {{name}}?', {
      name: target.name
    }))) return;

    setUpdatingId(target._id);
    try {
      const response = await setUserBlocked(target._id, blocked);
      setUsers((current) => current.map((item) => (
        item._id === target._id ? { ...item, isActive: response.data.data.isActive } : item
      )));
      setDetail((current) => current?._id === target._id
        ? { ...current, isActive: response.data.data.isActive }
        : current);
      toast.success(translateText(response.data.message));
    } catch (error) {
      toast.error(error.response?.data?.message || translateText("Failed to update user access"));
    } finally {
      setUpdatingId('');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">{translateText("Manage Users")}</h1>
        <p className="mt-1 text-sm text-gray-500">{translateText("View account details and manage platform access.")}</p>
      </div>

      <div className="card flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            className="input-field pl-10"
            placeholder={translateText("Search by name, phone, or email")}
          />
        </div>
        <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="input-field sm:w-40">
          <option value="">{translateText("All statuses")}</option>
          <option value="active">{translateText("Active")}</option>
          <option value="blocked">{translateText("Blocked")}</option>
        </select>
      </div>

      <div className="card overflow-x-auto p-0">
        {loading ? (
          <LoadingIndicator size="medium" className="min-h-40" />
        ) : users.length ? (
          <table className="w-full min-w-[640px]">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="table-header">{translateText("User")}</th>
                <th className="table-header">{translateText("Status")}</th>
                <th className="table-header">{translateText("Joined")}</th>
                <th className="table-header">{translateText("Actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {users.map((target) => (
                <tr key={target._id}>
                  <td className="table-cell">
                    <p className="font-medium">{target.name}</p>
                    <p className="text-xs text-gray-500">{target.phone}{target.email ? ` · ${target.email}` : ''}</p>
                  </td>
                  <td className="table-cell">
                    <span className={`badge ${target.isActive ? 'badge-green' : 'badge-red'}`}>
                      {target.isActive ? translateText("Active") : translateText("Blocked")}
                    </span>
                  </td>
                  <td className="table-cell">{new Date(target.createdAt).toLocaleDateString()}</td>
                  <td className="table-cell">
                    <div className="flex gap-1">
                      <button type="button" onClick={() => openDetails(target._id)} className="rounded-lg p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20" title={translateText("View details")}>
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleBlocked(target)}
                        disabled={updatingId === target._id}
                        className="rounded-lg p-2 text-orange-600 hover:bg-orange-50 disabled:opacity-50 dark:hover:bg-orange-900/20"
                        title={target.isActive ? translateText("Block user") : translateText("Unblock user")}
                      >
                        {target.isActive ? <ShieldBan className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="py-12 text-center text-sm text-gray-500">{translateText("No users found.")}</p>
        )}
      </div>

      {pagination?.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">{translateText("Page")}{" "}{page}{" "}{translateText("of")}{" "}{pagination.totalPages} · {pagination.total}{" "}{translateText("users")}</p>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>{translateText("Previous")}</button>
            <button type="button" className="btn-secondary" disabled={page >= pagination.totalPages} onClick={() => setPage((value) => value + 1)}>{translateText("Next")}</button>
          </div>
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setDetail(null)}>
          <section className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-gray-900" onClick={(event) => event.stopPropagation()}>
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold">{detail.name}</h2>
                <p className="text-sm text-gray-500">{translateText({
                  admin: 'Admin',
                  shopOwner: 'Shop Owner',
                  staff: 'Staff',
                  customer: 'Customer'
                }[detail.role] || detail.role)}</p>
              </div>
              <button type="button" onClick={() => setDetail(null)} className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-800" aria-label={translateText("Close details")}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Detail label={translateText("Phone")} value={detail.phone} icon={Phone} />
              <Detail label={translateText("Email")} value={detail.email || "Not provided"} icon={Mail} />
              <Detail label={translateText("Account status")} value={detail.isActive ? "Active" : "Blocked"} />
              <Detail label={translateText("Joined")} value={new Date(detail.createdAt).toLocaleString()} icon={CalendarDays} />
              <Detail label={translateText("Last login")} value={detail.lastLogin ? new Date(detail.lastLogin).toLocaleString() : "No login recorded"} />
              {detail.shop && (
                <>
                  <Detail label={translateText("Shop")} value={detail.shop.name} icon={Store} />
                  <Detail label={translateText("Shop phone")} value={detail.shop.phone || "Not provided"} icon={Phone} />
                  <Detail
                    label={translateText("Shop address")}
                    value={[detail.shop.address?.street, detail.shop.address?.city, detail.shop.address?.state, detail.shop.address?.pincode].filter(Boolean).join(', ') || "Not provided"}
                    icon={MapPin}
                  />
                </>
              )}
              {detail.permissions?.length > 0 && <Detail label={translateText("Permissions")} value={detail.permissions.join(', ')} />}
            </dl>
            <button
              type="button"
              className={detail.isActive ? "btn-danger mt-6" : "btn-primary mt-6"}
              disabled={updatingId === detail._id}
              onClick={() => toggleBlocked(detail)}
            >
              {detail.isActive ? translateText("Block account") : translateText("Unblock account")}
            </button>
          </section>
        </div>
      )}
    </div>
  );
}

function Detail({ label, value, icon: Icon }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium uppercase text-gray-500">{label}</dt>
      <dd className="mt-1 flex items-start gap-2 break-words text-sm">
        {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />}
        {value}
      </dd>
    </div>
  );
}
