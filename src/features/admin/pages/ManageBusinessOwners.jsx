import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage, translateText } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import {
  createBusinessOwner,
  deleteBusinessOwner,
  getBusinessOwner,
  listBusinessCategories,
  listBusinessOwners,
  toggleBusinessOwnerBlock
} from '@/features/admin/services/adminService';
import toast from 'react-hot-toast';
import {
  Users, Plus, Search, ShieldBan, ShieldCheck, Trash2, X, Eye,
  Store, Phone, Clock, Calendar, MapPin
} from 'lucide-react';

export default function ManageBusinessOwners() {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const requestedStatus = searchParams.get('status');
  const initialFilter = ['active', 'blocked'].includes(requestedStatus) ? requestedStatus : 'all';
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState(initialFilter);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showDetail, setShowDetail] = useState(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', password: '', shopName: '', businessCategory: '' });
  const [categories, setCategories] = useState([]);

  useEffect(() => { fetchCategories(); }, []);

  const fetchCategories = async () => {
    try {
      const res = await listBusinessCategories();
      setCategories(res.data.data || []);
    } catch {
      toast.error(translateText("Failed to load categories"));
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => fetchOwners(controller.signal), search ? 250 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filter, search, page]);

  const fetchOwners = async (signal) => {
    setLoading(true);
    try {
      const params = {};
      if (filter !== 'all') params.status = filter;
      if (search) params.search = search;
      params.page = page;
      params.limit = 50;
      const res = await listBusinessOwners(params, signal);
      setOwners(res.data.data || []);
      setPagination(res.data.pagination || null);
    } catch (err) {
      if (err.code !== 'ERR_CANCELED') toast.error(translateText("Failed to load business owners"));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name || !form.phone || !form.password || !form.shopName || !form.businessCategory) {
      toast.error(translateText("All fields are required"));
      return;
    }
    setCreating(true);
    try {
      await createBusinessOwner({
        name: form.name,
        phone: form.phone,
        password: form.password,
        shopName: form.shopName,
        businessCategory: form.businessCategory
      });
      toast.success(translateText("Business owner created successfully"));
      setShowModal(false);
      setForm({ name: '', phone: '', password: '', shopName: '', businessCategory: '' });
      fetchOwners();
    } catch (err) {
      toast.error(err.response?.data?.message || translateText("Failed to create"));
    } finally {
      setCreating(false);
    }
  };

  const handleToggleBlock = async (id) => {
    try {
      const res = await toggleBusinessOwnerBlock(id);
      toast.success(translateText(res.data.message));
      fetchOwners();
    } catch (err) {
      toast.error(translateText("Failed"));
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(translateText('Delete "{{name}}" and all their data? This cannot be undone.', {
      name
    }))) return;
    try {
      await deleteBusinessOwner(id);
      toast.success(translateText("Business owner deleted"));
      fetchOwners();
    } catch (err) {
      toast.error(translateText("Failed to delete"));
    }
  };

  const viewDetail = async (id) => {
    try {
      const res = await getBusinessOwner(id);
      setShowDetail(res.data.data);
    } catch (err) {
      toast.error(translateText("Failed to load details"));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Users className="h-6 w-6" />{translateText("Manage Business Owners")}</h1>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
          <Plus className="h-4 w-4" />{translateText("Create Business Owner")}</button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder={translateText("Search by name or phone...")}
            className="input-field pl-10"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <div className="flex gap-2">
          {['all', 'active', 'blocked'].map(s => (
            <button
              key={s}
              onClick={() => { setFilter(s); setPage(1); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${
                filter === s
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Owners List */}
      {loading ? (
        <LoadingIndicator size="medium" className="py-8" />
      ) : owners.length === 0 ? (
        <div className="card text-center py-12">
          <Users className="h-12 w-12 mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500">{translateText("No business owners found")}</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {owners.map(owner => (
            <div key={owner._id} className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg ${
                  owner.isActive ? 'bg-green-500' : 'bg-red-400'
                }`}>
                  {owner.name?.charAt(0)?.toUpperCase()}
                </div>
                <div>
                  <h3 className="font-semibold text-lg">{owner.name}</h3>
                  <p className="text-sm text-gray-500 flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" /> {owner.phone}
                  </p>
                  {owner.shop && (
                    <p className="text-sm text-gray-500 flex items-center gap-1">
                      <Store className="h-3.5 w-3.5" /> {owner.shop.name}
                      {owner.shop.businessCategory && (
                        <span className="text-xs bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300 px-2 py-0.5 rounded-full ml-1">
                          {owner.shop.businessCategory.name}
                        </span>
                      )}
                    </p>
                  )}
                  <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />{" "}{translateText("Joined")}{" "}{new Date(owner.createdAt).toLocaleDateString()}
                    </span>
                    {owner.lastLogin && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />{" "}{translateText("Last:")}{" "}{new Date(owner.lastLogin).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 ml-16 sm:ml-0">
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  owner.isActive
                    ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                    : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
                }`}>
                  {owner.isActive ? translateText("Active") : translateText("Blocked")}
                </span>
                <button onClick={() => viewDetail(owner._id)}
                  className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700" title={translateText("View Details")}>
                  <Eye className="h-4 w-4 text-blue-500" />
                </button>
                <button onClick={() => handleToggleBlock(owner._id)}
                  className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                  title={owner.isActive ? translateText("Block") : translateText("Unblock")}>
                  {owner.isActive
                    ? <ShieldBan className="h-4 w-4 text-orange-500" />
                    : <ShieldCheck className="h-4 w-4 text-green-500" />}
                </button>
                <button onClick={() => handleDelete(owner._id, owner.name)}
                  className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700" title={translateText("Delete")}>
                  <Trash2 className="h-4 w-4 text-red-500" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {pagination?.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">{translateText("Page")}{pagination.page}{" "}{translateText("of")}{" "}{pagination.totalPages} ({pagination.total}{translateText("owners)")}</p>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn-secondary"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >{translateText("Previous")}</button>
            <button
              type="button"
              className="btn-secondary"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((current) => Math.min(pagination.totalPages, current + 1))}
            >{translateText("Next")}</button>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Plus className="h-5 w-5" />{translateText("Create Business Owner")}</h2>
              <button onClick={() => setShowModal(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="text-sm font-medium">{translateText("Owner Name *")}</label>
                <input type="text" className="input-field" placeholder={translateText("Full name")}
                  value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div>
                <label className="text-sm font-medium">{translateText("Shop Name *")}</label>
                <input type="text" className="input-field" placeholder={translateText("Business/Shop name")}
                  value={form.shopName} onChange={(e) => setForm({ ...form, shopName: e.target.value })} required />
              </div>
              <div>
                <label className="text-sm font-medium">{translateText("Shop Type / Category *")}</label>
                <select className="input-field" value={form.businessCategory}
                  onChange={(e) => setForm({ ...form, businessCategory: e.target.value })} required>
                  <option value="">{translateText("Select category...")}</option>
                  {categories.map(cat => (
                    <option key={cat._id} value={cat._id}>{cat.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">{translateText("Phone Number *")}</label>
                <input type="tel" className="input-field" placeholder={translateText("9876543210")} maxLength={10}
                  value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })} required />
              </div>
              <div>
                <label className="text-sm font-medium">{translateText("Password *")}</label>
                <input type="password" className="input-field" placeholder={translateText("Min 6 characters")} minLength={6}
                  value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700">{translateText("Cancel")}</button>
                <button type="submit" disabled={creating} className="flex-1 btn-primary">
                  {creating ? translateText("Creating...") : translateText("Create Account")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-lg p-6 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">{translateText("Business Owner Details")}</h2>
              <button onClick={() => setShowDetail(null)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-2xl ${
                  showDetail.isActive ? 'bg-green-500' : 'bg-red-400'
                }`}>
                  {showDetail.name?.charAt(0)?.toUpperCase()}
                </div>
                <div>
                  <h3 className="text-xl font-bold">{showDetail.name}</h3>
                  <p className="text-gray-500">{showDetail.phone}</p>
                  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium mt-1 ${
                    showDetail.isActive
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {showDetail.isActive ? translateText("Active") : translateText("Blocked")}
                  </span>
                </div>
              </div>

              {showDetail.shop && (
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 space-y-2">
                  <h4 className="font-semibold flex items-center gap-2">
                    <Store className="h-4 w-4" /> {showDetail.shop.name}
                  </h4>
                  {showDetail.shop.businessCategory && (
                    <p className="text-sm">{translateText("Category:")}{" "}<span className="font-medium">{showDetail.shop.businessCategory.name}</span></p>
                  )}
                  {showDetail.shop.phone && (
                    <p className="text-sm flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {showDetail.shop.phone}</p>
                  )}
                  {showDetail.shop.address?.city && (
                    <p className="text-sm flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {[showDetail.shop.address.street, showDetail.shop.address.city, showDetail.shop.address.state].filter(Boolean).join(', ')}
                    </p>
                  )}
                  {showDetail.shop.services?.length > 0 && (
                    <div className="mt-2">
                      <p className="text-sm font-medium mb-1">{translateText("Services:")}</p>
                      <div className="flex flex-wrap gap-1">
                        {showDetail.shop.services.map((s, i) => (
                          <span key={i} className="text-xs bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300 px-2 py-1 rounded-full">
                            {s.name} - ₹{s.price}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
                  <p className="text-gray-500">{translateText("Appointments")}</p>
                  <p className="text-xl font-bold">{showDetail.appointmentCount || 0}</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
                  <p className="text-gray-500">{translateText("Joined")}</p>
                  <p className="font-medium">{new Date(showDetail.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
