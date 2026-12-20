import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '@/shared/api/axios';
import { useAuth } from '@/shared/contexts/AuthContext';
import { Package, ShoppingBag } from 'lucide-react';
import { translateText } from '@/shared/contexts/LanguageContext';
import LoadingIndicator from '@/shared/components/LoadingIndicator';

export default function SupplierDashboard() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [productCount, setProductCount] = useState(null);
  const [loading, setLoading] = useState(true);
  const canAccessProducts = Boolean(user);

  useEffect(() => {
    fetchData();
  }, [canAccessProducts]);

  const fetchData = async () => {
    setLoading(true);
    try {
      let nextProductCount = null;
      if (canAccessProducts) {
        try {
          const productsRes = await api.get('/products', { params: { page: 1, limit: 1 } });
          nextProductCount = productsRes.data?.pagination?.total || 0;
        } catch (error) {
          if (error.response?.status !== 403) {
            toast.error(translateText("Failed to load product count"), { id: 'supplier-product-count-error' });
          }
        }
      }

      const ordersRes = await api.get('/market/orders/supplier');
      setProductCount(nextProductCount);
      setOrders(ordersRes.data?.data || []);
    } catch (error) {
      toast.error(translateText("Failed to load supplier dashboard"), { id: 'supplier-dashboard-error' });
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (orderId, status) => {
    try {
      await api.patch(`/market/orders/${orderId}/status`, { status });
      toast.success(translateText("Order status updated"));
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || translateText("Failed to update status"));
    }
  };

  if (loading) return <LoadingIndicator variant="page" size="large" className="h-64" />;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{translateText("Supplier Dashboard")}</h1>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="stat-card">
          <Package className="h-6 w-6 text-primary-600 mb-1" />
          <p className="text-2xl font-bold">{canAccessProducts ? (productCount ?? 0) : '-'}</p>
          <p className="text-xs text-gray-500">{translateText("My Products")}</p>
        </div>
        <div className="stat-card">
          <ShoppingBag className="h-6 w-6 text-primary-600 mb-1" />
          <p className="text-2xl font-bold">{orders.length}</p>
          <p className="text-xs text-gray-500">{translateText("My Orders")}</p>
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold mb-3">{translateText("Recent Orders")}</h2>
        {orders.length === 0 ? (
          <p className="text-sm text-gray-500">{translateText("No orders yet.")}</p>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <div key={order._id} className="border border-[color:var(--brand-teal)]/20 rounded-lg p-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{order.orderNumber}</p>
                    <p className="text-xs text-gray-500">{order.customerName} - {order.customerPhone}</p>
                    <p className="text-sm mt-1">{translateText("Rs")}{" "}{order.totalAmount}</p>
                  </div>
                  <select
                    className="input-field w-auto"
                    value={order.status}
                    onChange={(e) => updateStatus(order._id, e.target.value)}
                  >
                    <option value="pending">{translateText("pending")}</option>
                    <option value="confirmed">{translateText("confirmed")}</option>
                    <option value="completed">{translateText("completed")}</option>
                    <option value="cancelled">{translateText("cancelled")}</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
