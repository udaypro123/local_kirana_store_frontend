import { useEffect, useState } from 'react';
import { Check, Clock3, MapPin, Phone, Search, Store, X } from 'lucide-react';
import toast from 'react-hot-toast';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import { listShopkeeperRequests, updateShopkeeperRequest } from '@/features/admin/services/adminService';
import { translateText } from '@/shared/contexts/LanguageContext';

const statusOptions = ['all', 'pending', 'approved', 'rejected'];

export default function ManageShopkeeperRequests() {
  const [requests, setRequests] = useState([]);
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState('');

  const loadRequests = async () => {
    setLoading(true);
    try {
      const params = { status };
      if (search.trim()) params.search = search.trim();
      const response = await listShopkeeperRequests(params);
      setRequests(response.data.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || translateText('Failed to load shopkeeper requests'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadRequests, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [status, search]);

  const changeStatus = async (id, nextStatus) => {
    setUpdating(id);
    try {
      await updateShopkeeperRequest(id, nextStatus);
      toast.success(translateText(nextStatus === 'approved' ? 'Request approved' : 'Request rejected'));
      await loadRequests();
    } catch (error) {
      toast.error(error.response?.data?.message || translateText('Could not update request'));
    } finally {
      setUpdating('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[color:var(--brand-teal)]">{translateText('Admin workspace')}</p>
          <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold"><Store className="h-6 w-6" />{translateText('Shopkeeper requests')}</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{translateText('Review local store access requests and decide who should be contacted next.')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {statusOptions.map((option) => (
            <button key={option} type="button" onClick={() => setStatus(option)} className={`rounded-full px-3 py-2 text-xs font-semibold capitalize transition-colors ${status === option ? 'bg-[color:var(--brand-teal)] text-white' : 'bg-[color:var(--brand-mist-soft)] text-[color:var(--muted-text)] hover:bg-[color:var(--brand-mist)]/20'}`}>
              {translateText(option)}
            </button>
          ))}
        </div>
      </div>

      <div className="card flex items-center gap-3 p-3">
        <Search className="h-4 w-4 text-gray-400" />
        <input value={search} onChange={(event) => setSearch(event.target.value)} className="w-full bg-transparent text-sm outline-none" placeholder={translateText('Search by name, phone, shop or city')} />
      </div>

      {loading ? <LoadingIndicator variant="page" size="medium" className="h-64" /> : requests.length === 0 ? (
        <div className="card py-16 text-center text-sm text-gray-500 dark:text-gray-400">{translateText('No shopkeeper requests found.')}</div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {requests.map((request) => (
            <article key={request._id} className="card overflow-hidden p-0">
              <div className="flex items-start justify-between gap-4 border-b border-[color:var(--panel-border-light)] p-5 dark:border-[color:var(--panel-border-dark)]">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[color:var(--brand-mist-soft)] text-[color:var(--brand-teal)]"><Store className="h-5 w-5" /></div>
                  <div className="min-w-0"><h2 className="truncate font-bold">{request.shopName}</h2><p className="truncate text-sm text-gray-500 dark:text-gray-400">{request.name}</p></div>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${request.status === 'pending' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' : request.status === 'approved' ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'}`}>{translateText(request.status)}</span>
              </div>
              <div className="space-y-3 p-5">
                <div className="grid grid-cols-1 gap-2 text-sm text-gray-600 dark:text-gray-300 sm:grid-cols-2">
                  <span className="flex items-center gap-2"><Phone className="h-4 w-4 text-[color:var(--brand-teal)]" />{request.phone}</span>
                  <span className="flex items-center gap-2"><MapPin className="h-4 w-4 text-[color:var(--brand-teal)]" />{request.city}</span>
                  {request.businessCategory && <span className="flex items-center gap-2"><Store className="h-4 w-4 text-[color:var(--brand-teal)]" />{request.businessCategory}</span>}
                  <span className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-[color:var(--brand-teal)]" />{new Date(request.createdAt).toLocaleDateString()}</span>
                </div>
                {request.message && <p className="rounded-xl bg-gray-50 p-3 text-sm leading-6 text-gray-600 dark:bg-white/5 dark:text-gray-300">{request.message}</p>}
                {request.status === 'pending' && <div className="flex flex-wrap gap-2 pt-2"><button type="button" disabled={updating === request._id} onClick={() => changeStatus(request._id, 'approved')} className="btn-success inline-flex items-center gap-2"><Check className="h-4 w-4" />{translateText('Approve')}</button><button type="button" disabled={updating === request._id} onClick={() => changeStatus(request._id, 'rejected')} className="btn-danger inline-flex items-center gap-2"><X className="h-4 w-4" />{translateText('Reject')}</button></div>}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
