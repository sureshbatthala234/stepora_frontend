import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Header from './components/Header';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import ChatBox from './components/ChatBox';

// Pages
import UserDashboard from './pages/UserDashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminLogin from './pages/AdminLogin';
import AdminRegister from './pages/AdminRegister';
import AdminDashboard from './pages/AdminDashboard';

function AdminLogoutRoute() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const runLogout = async () => {
      await logout();
      if (active) {
        navigate('/admin/login', { replace: true });
      }
    };
    runLogout();
    return () => {
      active = false;
    };
  }, [logout, navigate]);

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', background: '#f6ede2' }}>
      <div className="spinner" style={{ width: '40px', height: '40px' }} />
    </div>
  );
}

function AppLayout() {
  const location = useLocation();
  const isAdminRoute =
    location.pathname.startsWith('/admin') &&
    !location.pathname.startsWith('/admin/login') &&
    !location.pathname.startsWith('/admin/register');
  const isUserDashboard =
    location.pathname === '/' ||
    location.pathname === '/cart' ||
    location.pathname === '/orders' ||
    location.pathname.startsWith('/user/');
  const isAuthRoute =
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname === '/admin/login' ||
    location.pathname === '/admin/register';
  const hideOuterChrome = isAdminRoute || isUserDashboard;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {!hideOuterChrome && !isAuthRoute && <Header />}
      <main style={{ flex: 1 }}>
        <Routes>
          {/* Public Auth & Storefront Routes */}
          <Route path="/" element={<UserDashboard initialTab="shop" />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/register" element={<AdminRegister />} />

          {/* Customer Protected Routes (blocked for ADMIN & unauthenticated) */}
          <Route
            path="/cart"
            element={
              <ProtectedRoute requiredRole="CUSTOMER">
                <UserDashboard initialTab="cart" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <ProtectedRoute requiredRole="CUSTOMER">
                <UserDashboard initialTab="orders" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/user/cart"
            element={
              <ProtectedRoute requiredRole="CUSTOMER">
                <UserDashboard initialTab="cart" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/user/orders"
            element={
              <ProtectedRoute requiredRole="CUSTOMER">
                <UserDashboard initialTab="orders" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/user/myorder"
            element={
              <ProtectedRoute requiredRole="CUSTOMER">
                <UserDashboard initialTab="orders" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/user/myorders"
            element={
              <ProtectedRoute requiredRole="CUSTOMER">
                <UserDashboard initialTab="orders" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/user/profile"
            element={
              <ProtectedRoute requiredRole="CUSTOMER">
                <UserDashboard initialTab="reset-password" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/user/tracking"
            element={
              <ProtectedRoute requiredRole="CUSTOMER">
                <UserDashboard initialTab="order-tracking" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/user/wishlist"
            element={<UserDashboard initialTab="wishlist" />}
          />
          <Route
            path="/user/payments"
            element={
              <ProtectedRoute requiredRole="CUSTOMER">
                <UserDashboard initialTab="payments" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/user/reviews"
            element={<UserDashboard initialTab="reviews" />}
          />
          <Route
            path="/user/notifications"
            element={<UserDashboard initialTab="notifications" />}
          />
          <Route
            path="/user/recently-viewed"
            element={<UserDashboard initialTab="recently-viewed" />}
          />
          <Route
            path="/user/recommended"
            element={<UserDashboard initialTab="recommended" />}
          />
          <Route
            path="/user/*"
            element={
              <ProtectedRoute requiredRole="CUSTOMER">
                <UserDashboard initialTab="shop" />
              </ProtectedRoute>
            }
          />

          {/* Admin Protected Routes (blocked for CUSTOMER & unauthenticated) */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <AdminDashboard initialTab="overview" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/product"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <AdminDashboard initialTab="product" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/products"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <AdminDashboard initialTab="product" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/add-product"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <AdminDashboard initialTab="add-new" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/update-product"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <AdminDashboard initialTab="update-product" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/remove-product"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <AdminDashboard initialTab="remove-product" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/current-orders"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <AdminDashboard initialTab="current-order" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/orders"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <AdminDashboard initialTab="current-order" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/completed-orders"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <AdminDashboard initialTab="completed-order" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reset-password"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <AdminDashboard initialTab="reset-password" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/logout"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <AdminLogoutRoute />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/*"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <Navigate to="/admin/dashboard" replace />
              </ProtectedRoute>
            }
          />

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!hideOuterChrome && !isAuthRoute && <Footer />}
      {!isAdminRoute && <ChatBox />}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppLayout />
      </Router>
    </AuthProvider>
  );
}

export default App;
