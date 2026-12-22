import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useLanguage } from '@/shared/contexts/LanguageContext';
import Layout from '@/shared/components/layout/Layout';
import LoadingIndicator from '@/shared/components/LoadingIndicator';
import RequireRole from '@/app/guards/RequireRole';

const AdminDashboard = lazy(() => import('@/features/admin/pages/AdminDashboard'));
const ManageBusinessOwners = lazy(() => import('@/features/admin/pages/ManageBusinessOwners'));
const ManageUsers = lazy(() => import('@/features/admin/pages/ManageUsers'));
const ManageCategories = lazy(() => import('@/features/admin/pages/ManageCategories'));
const ManageShopkeeperRequests = lazy(() => import('@/features/admin/pages/ManageShopkeeperRequests'));
const Login = lazy(() => import('@/features/auth/pages/Login'));
const Register = lazy(() => import('@/features/auth/pages/Register'));
const ShopkeeperRequest = lazy(() => import('@/features/auth/pages/ShopkeeperRequest'));
const DeleteAccount = lazy(() => import('@/features/auth/pages/DeleteAccount'));
const Billing = lazy(() => import('@/features/business/pages/Billing'));
const Customers = lazy(() => import('@/features/business/pages/Customers'));
const Dashboard = lazy(() => import('@/features/business/pages/Dashboard'));
const Inventory = lazy(() => import('@/features/business/pages/Inventory'));
const Products = lazy(() => import('@/features/business/pages/Products'));
const Reports = lazy(() => import('@/features/business/pages/Reports'));
const Settings = lazy(() => import('@/features/business/pages/Settings'));
const ShopRequirements = lazy(() => import('@/features/business/pages/ShopRequirements'));
const Suppliers = lazy(() => import('@/features/business/pages/Suppliers'));
const Udhaar = lazy(() => import('@/features/business/pages/Udhaar'));
const MyOrders = lazy(() => import('@/features/customer/pages/MyOrders'));
const ProductDetails = lazy(() => import('@/features/marketplace/pages/ProductDetails'));
const Communications = lazy(() => import('@/features/communication/pages/Communications'));
const ShopUsers = lazy(() => import('@/features/business/pages/ShopUsers'));
const CategoryShops = lazy(() => import('@/features/marketplace/pages/CategoryShops'));
const Explore = lazy(() => import('@/features/marketplace/pages/Explore'));
const Landing = lazy(() => import('@/features/marketplace/pages/Landing'));
const ShopDetail = lazy(() => import('@/features/marketplace/pages/ShopDetail'));
const SupplierDashboard = lazy(() => import('@/features/supplier/pages/SupplierDashboard'));
const UserGuide = lazy(() => import('@/features/customer/pages/UserGuide'));

const ALL_ROLES = ['admin', 'shopOwner', 'staff', 'customer'];
const BUSINESS_ROLES = ['shopOwner', 'staff'];

function RootRoute() {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();

  if (loading) {
    return <LoadingIndicator variant="page" size="large" className="min-h-screen" />;
  }

  if (!user) {
    return pathname === '/' ? <Landing /> : <Navigate to="/login" replace />;
  }

  return <Layout />;
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingIndicator variant="page" size="large" className="min-h-screen" />;
  return user ? <Navigate to={location.state?.from || '/'} replace /> : children;
}

function RoleDashboard() {
  const { user } = useAuth();
  if (user?.role === 'admin') return <AdminDashboard />;
  if (user?.role === 'customer') return <Explore />;
  if (user?.role === 'staff' && user.supplierProfile) return <SupplierDashboard />;
  return <Dashboard />;
}

export default function AppRouter() {
  useLanguage();

  return (
    <Suspense fallback={<LoadingIndicator variant="page" size="large" className="min-h-screen" />}>
      <Routes>
        <Route path="/delete-account" element={<DeleteAccount />} />
        <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
        <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
        <Route path="/shopkeeper-request" element={<GuestOnly><ShopkeeperRequest /></GuestOnly>} />
        <Route path="/" element={<RootRoute />}>
          <Route index element={<RoleDashboard />} />

          <Route element={<RequireRole roles={['admin']} />}>
            <Route path="manage-users" element={<ManageUsers />} />
            <Route path="manage-owners" element={<ManageBusinessOwners />} />
            <Route path="manage-requests" element={<ManageShopkeeperRequests />} />
            <Route path="manage-categories" element={<ManageCategories />} />
          </Route>

          <Route element={<RequireRole roles={BUSINESS_ROLES} />}>
            <Route path="products" element={<RequireRole roles={BUSINESS_ROLES} permission="products"><Products /></RequireRole>} />
            <Route path="billing" element={<RequireRole roles={BUSINESS_ROLES} permission="billing"><Billing /></RequireRole>} />
            <Route path="customers" element={<RequireRole roles={BUSINESS_ROLES} permission="customers"><Customers /></RequireRole>} />
            <Route path="udhaar" element={<RequireRole roles={BUSINESS_ROLES} permission="billing"><Udhaar /></RequireRole>} />
            <Route path="inventory" element={<RequireRole roles={BUSINESS_ROLES} permission="inventory"><Inventory /></RequireRole>} />
            <Route path="reports" element={<RequireRole roles={BUSINESS_ROLES} permission="reports"><Reports /></RequireRole>} />
            <Route path="suppliers" element={<RequireRole roles={BUSINESS_ROLES} permission="inventory"><Suppliers /></RequireRole>} />
            <Route path="requirements" element={<RequireRole roles={['shopOwner']}><ShopRequirements /></RequireRole>} />
          </Route>

          <Route element={<RequireRole roles={['shopOwner']} />}>
            <Route path="shop-users" element={<ShopUsers />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          <Route element={<RequireRole roles={['admin']} />}>
            <Route path="settings" element={<Settings />} />
          </Route>

          <Route element={<RequireRole roles={['customer']} />}>
            <Route path="settings" element={<Settings />} />
          </Route>

          <Route element={<RequireRole roles={['customer', 'shopOwner']} />}>
            <Route path="communications" element={<Communications />} />
          </Route>

          <Route element={<RequireRole roles={ALL_ROLES} />}>
            <Route path="product/:productId" element={<ProductDetails />} />
            <Route path="explore" element={<Explore />} />
            <Route path="explore/:slug" element={<CategoryShops />} />
            <Route path="explore/:slug/shop/:shopId" element={<ShopDetail />} />
          </Route>

          <Route element={<RequireRole roles={['customer', 'shopOwner']} />}>
            <Route path="guide" element={<UserGuide />} />
          </Route>

          <Route element={<RequireRole roles={['customer']} />}>
            <Route path="my-requirements" element={<Navigate to="/my-orders" replace />} />
            <Route path="my-appointments" element={<Navigate to="/my-orders" replace />} />
            <Route path="my-orders" element={<MyOrders />} />
          </Route>

          <Route element={<RequireRole roles={['staff']} requiresSupplierProfile />}>
            <Route path="supplier-dashboard" element={<SupplierDashboard />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
