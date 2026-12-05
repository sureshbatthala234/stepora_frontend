import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import AdminOverviewPage from '../components/admin/AdminOverviewPage';
import {
  ProductSection,
  UpdateProductSection,
  RemoveProductSection,
  CurrentOrderSection,
  CompletedOrderSection,
  ResetPasswordSection,
} from '../components/admin/AdminServiceViews';
import '../styles/adminDashboard.css';

const SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', icon: '🏠' },
  { id: 'product', label: 'Product', icon: '👟' },
  { id: 'add-new', label: 'Add New', icon: '➕' },
  { id: 'update-product', label: 'Update Product', icon: '✏️' },
  { id: 'remove-product', label: 'Remove Product', icon: '🗑️' },
  { id: 'current-order', label: 'Current Order', icon: '⏳' },
  { id: 'completed-order', label: 'Completed Order', icon: '✅' },
  { id: 'reset-password', label: 'Reset Password', icon: '🔑' },
  { id: 'logout', label: 'Logout', icon: '🚪' },
];

const ADMIN_TAB_ROUTES = {
  overview: '/admin/dashboard',
  product: '/admin/product',
  'add-new': '/admin/add-product',
  'update-product': '/admin/update-product',
  'remove-product': '/admin/remove-product',
  'current-order': '/admin/current-orders',
  'completed-order': '/admin/completed-orders',
  'reset-password': '/admin/reset-password',
  logout: '/admin/logout',
};

export default function AdminDashboard({ initialTab = 'overview', initialMenu = null }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState(initialTab);
  // Single active overlay menu/dropdown/modal: 'profile' | 'add-new' | 'logout' | 'mobile-sidebar' | null
  const [activeMenu, setActiveMenu] = useState(initialMenu);
  const [searchQuery, setSearchQuery] = useState('');
  const profileMenuRef = useRef(null);

  const sidebarOpen = activeMenu === 'mobile-sidebar';
  const profileMenuOpen = activeMenu === 'profile';
  const addModalOpen = activeMenu === 'add-new';
  const logoutModalOpen = activeMenu === 'logout';

  // Live data states
  const [reportRange, setReportRange] = useState('overall');
  const [report, setReport] = useState(null);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [currentOrders, setCurrentOrders] = useState([]);
  const [completedOrders, setCompletedOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [addSuccess, setAddSuccess] = useState('');

  const [productForm, setProductForm] = useState({
    name: '',
    brand: '',
    description: '',
    price: '',
    stock: '',
    categoryId: '',
    imageUrls: '',
  });

  const fetchReportByRange = useCallback(async (range) => {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const y = now.getFullYear();
    const m = now.getMonth() + 1;

    let url = '/admin/business/overall';
    if (range === 'today') url = `/admin/business/daily?date=${dateStr}`;
    else if (range === 'month') url = `/admin/business/monthly?year=${y}&month=${m}`;
    else if (range === 'year') url = `/admin/business/yearly?year=${y}`;

    const res = await api.get(url);
    setReport(res.data);
  }, []);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, prodRes, currRes, compRes] = await Promise.all([
        api.get('/api/categories'),
        api.get('/admin/products'),
        api.get('/admin/orders/current'),
        api.get('/admin/orders/completed'),
      ]);
      setCategories(catRes.data || []);
      setProducts(prodRes.data || []);
      setCurrentOrders(currRes.data || []);
      setCompletedOrders(compRes.data || []);
      if (catRes.data?.length > 0) {
        setProductForm((prev) => ({
          ...prev,
          categoryId: prev.categoryId || catRes.data[0].categoryId,
        }));
      }
      await fetchReportByRange(reportRange);
    } catch (err) {
      console.error('Failed to load admin dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, [fetchReportByRange, reportRange]);

  useEffect(() => {
    setActiveTab(initialTab);
    setActiveMenu(initialMenu);
  }, [initialTab, initialMenu]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Close open dropdown/drawer on outside click or Escape
  useEffect(() => {
    if (activeMenu !== 'profile' && activeMenu !== 'mobile-sidebar') return undefined;

    const handlePointerDown = (e) => {
      // Let navigation buttons handle their own toggle/close without double-firing
      if (e.target.closest('.admin-sidebar, .admin-notif-btn, .admin-mobile-toggle')) {
        return;
      }
      if (profileMenuRef.current && profileMenuRef.current.contains(e.target)) {
        return;
      }
      setActiveMenu(null);
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActiveMenu(null);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeMenu]);

  const toggleMenu = (menuName) => {
    setActiveMenu((prev) => (prev === menuName ? null : menuName));
  };

  const navigateToTab = (tabId) => {
    setActiveMenu(null);
    setActiveTab(tabId);
    const targetRoute = ADMIN_TAB_ROUTES[tabId];
    if (targetRoute && location.pathname !== targetRoute) {
      navigate(targetRoute);
    }
  };

  const closeOverlayModal = () => {
    setActiveMenu(null);
    if (location.pathname === '/admin/add-product' || location.pathname === '/admin/logout') {
      navigate('/admin/dashboard', { replace: true });
    }
  };

  const handleRangeChange = async (newRange) => {
    setReportRange(newRange);
    try {
      await fetchReportByRange(newRange);
    } catch (err) {
      console.error('Failed to update report range:', err);
    }
  };

  const handleConfirmLogout = async () => {
    await logout();
    setActiveMenu(null);
    navigate('/admin/login');
  };

  const handleSidebarClick = (id) => {
    if (id === 'logout') {
      setActiveMenu(null);
      navigate('/admin/logout', { replace: true });
      return;
    }

    const hadOpenMenu = activeMenu !== null;
    setActiveMenu(null);

    // If an overlay menu was open, close it and show this service;
    // otherwise clicking the currently active non-overview service toggles it closed to Overview.
    if (!hadOpenMenu && activeTab === id && id !== 'overview') {
      navigateToTab('overview');
    } else {
      navigateToTab(id);
    }
  };

  const handleNotificationClick = () => {
    const hadOpenMenu = activeMenu !== null;
    setActiveMenu(null);
    if (!hadOpenMenu && activeTab === 'current-order') {
      navigateToTab('overview');
    } else {
      navigateToTab('current-order');
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setAddSuccess('');
    try {
      const urls = productForm.imageUrls
        .split('\n')
        .map((u) => u.trim())
        .filter((u) => u.length > 0);

      await api.post('/admin/products/add', {
        name: productForm.name,
        brand: productForm.brand,
        description: productForm.description,
        price: parseFloat(productForm.price),
        stock: parseInt(productForm.stock, 10),
        categoryId: parseInt(productForm.categoryId, 10),
        imageUrls: urls,
      });

      setActiveMenu(null);
      setAddSuccess(`Product "${productForm.name}" added successfully!`);
      setProductForm({
        name: '',
        brand: '',
        description: '',
        price: '',
        stock: '',
        categoryId: categories[0]?.categoryId || '',
        imageUrls: '',
      });
      await loadDashboardData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add product');
    } finally {
      setActionLoading(false);
    }
  };

  const searchedProducts = searchQuery.trim()
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (p.categoryName || '').toLowerCase().includes(searchQuery.toLowerCase())
      )
    : products;

  const activeItem = SIDEBAR_ITEMS.find((item) => item.id === activeTab) || SIDEBAR_ITEMS[0];

  const renderMainContent = () => {
    if (loading && !report) {
      return (
        <div className="warm-card" style={{ textAlign: 'center', padding: '4rem 1rem' }}>
          <div className="spinner" style={{ width: 36, height: 36 }} />
          <p style={{ marginTop: '1rem', color: '#8c6d52', fontWeight: 600 }}>Loading dashboard data...</p>
        </div>
      );
    }

    switch (activeTab) {
      case 'overview':
        return (
          <AdminOverviewPage
            report={report}
            reportRange={reportRange}
            onRangeChange={handleRangeChange}
            products={searchedProducts}
            categories={categories}
            currentOrders={currentOrders}
            completedOrders={completedOrders}
            onNavigate={navigateToTab}
          />
        );
      case 'product':
        return (
          <ProductSection
            products={searchedProducts}
            categories={categories}
            onProductAdded={loadDashboardData}
          />
        );
      case 'add-new':
        return (
          <div className="warm-card full-height">
            <div className="warm-card-header">
              <div className="warm-card-title">
                <span>➕</span>
                <span>Add New Footwear Product</span>
              </div>
              <button
                type="button"
                className="btn-warm-outline"
                onClick={() => navigateToTab('product')}
              >
                View All Products →
              </button>
            </div>
            {addSuccess && <div className="alert-box alert-success">{addSuccess}</div>}
            <div className="admin-scroll-body">
              <form onSubmit={handleAddProduct} style={{ maxWidth: '680px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                  <div className="form-group">
                    <label className="form-label">Product Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Nike Air Max Plus"
                      value={productForm.name}
                      onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Brand</label>
                    <input
                      type="text"
                      placeholder="e.g. Nike, Adidas, Puma"
                      value={productForm.brand}
                      onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.85rem' }}>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select
                      value={productForm.categoryId}
                      onChange={(e) => setProductForm({ ...productForm, categoryId: e.target.value })}
                      required
                    >
                      {categories.map((c) => (
                        <option key={c.categoryId} value={c.categoryId}>
                          {c.categoryName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Price (INR)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      placeholder="7999.00"
                      value={productForm.price}
                      onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Initial Stock</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="25"
                      value={productForm.stock}
                      onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    rows="3"
                    placeholder="Detailed description of features and materials"
                    value={productForm.description}
                    onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Image URLs (one URL per line)</label>
                  <textarea
                    rows="3"
                    placeholder="https://images.unsplash.com/photo-..."
                    value={productForm.imageUrls}
                    onChange={(e) => setProductForm({ ...productForm, imageUrls: e.target.value })}
                  />
                </div>
                <button type="submit" className="btn-warm" disabled={actionLoading}>
                  {actionLoading ? 'Publishing...' : 'Add Footwear'}
                </button>
              </form>
            </div>
          </div>
        );
      case 'update-product':
        return (
          <UpdateProductSection
            products={searchedProducts}
            categories={categories}
            onProductUpdated={loadDashboardData}
          />
        );
      case 'remove-product':
        return (
          <RemoveProductSection
            products={searchedProducts}
            onProductRemoved={loadDashboardData}
          />
        );
      case 'current-order':
        return (
          <CurrentOrderSection
            orders={currentOrders}
            onStatusUpdated={loadDashboardData}
          />
        );
      case 'completed-order':
        return <CompletedOrderSection orders={completedOrders} />;
      case 'reset-password':
        return <ResetPasswordSection />;
      default:
        return null;
    }
  };

  return (
    <div className="admin-shell">
      {/* 1. Fixed Top Navigation Bar */}
      <header className="admin-topbar">
        <div className="admin-topbar-left">
          <button
            type="button"
            className="admin-mobile-toggle"
            onClick={() => toggleMenu('mobile-sidebar')}
            title="Toggle sidebar"
          >
            ☰
          </button>

          <div className="admin-brand">
            <div className="admin-brand-badge">👟</div>
            <span>Stepora</span>
          </div>

          <div className="admin-topbar-divider" />

          <div className="admin-topbar-title">
            <span>⊞</span>
            <span>Web Dashboard &bull; {activeItem.label}</span>
          </div>
        </div>

        <div className="admin-topbar-right">
          <div className="admin-search-box">
            <span>🔍</span>
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="admin-notif-btn"
            title="Current Orders"
            onClick={handleNotificationClick}
          >
            <span>🔔</span>
            {currentOrders.length > 0 && <span className="admin-notif-dot" />}
          </button>

          <div className="admin-profile-pill" ref={profileMenuRef}>
            <button
              type="button"
              className="admin-profile-trigger"
              onClick={() => toggleMenu('profile')}
            >
              <span className="admin-avatar-circle">
                {(user || 'A').charAt(0).toUpperCase()}
              </span>
              <span>{user || 'Admin'}</span>
              <span style={{ fontSize: '0.7rem' }}>▼</span>
            </button>

            {profileMenuOpen && (
              <div className="admin-dropdown-menu">
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => navigateToTab('reset-password')}
                >
                  <span>🔑</span> Reset Password
                </button>
                <button
                  type="button"
                  className="dropdown-item logout"
                  onClick={() => {
                    setActiveMenu(null);
                    navigate('/admin/logout', { replace: true });
                  }}
                >
                  <span>🚪</span> Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 2. Body: Fixed Left Sidebar + Dynamic Main Content */}
      <div className="admin-body">
        <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
          <nav className="admin-nav-list">
            {SIDEBAR_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`admin-nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => handleSidebarClick(item.id)}
              >
                <span className="admin-nav-icon">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="admin-sidebar-footer">
            <div className="admin-sidebar-user">
              <div className="admin-avatar-circle">
                {(user || 'A').charAt(0).toUpperCase()}
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="admin-sidebar-username">{user || 'Admin'}</div>
                <div className="admin-sidebar-role">Store Administrator</div>
              </div>
            </div>
          </div>
        </aside>

        {/* 3. Dynamic Main Content Area */}
        <main className="admin-main" key={activeTab}>
          {renderMainContent()}
        </main>
      </div>

      {/* Add New Product Modal */}
      <Modal
        isOpen={addModalOpen}
        onClose={closeOverlayModal}
        title="Add New Footwear Product"
      >
        <form onSubmit={handleAddProduct}>
          <div className="form-group">
            <label className="form-label">Product Name</label>
            <input
              type="text"
              placeholder="e.g. Nike Air Max Plus"
              value={productForm.name}
              onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Brand</label>
            <input
              type="text"
              placeholder="e.g. Nike, Adidas, Puma"
              value={productForm.brand}
              onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Category</label>
            <select
              value={productForm.categoryId}
              onChange={(e) => setProductForm({ ...productForm, categoryId: e.target.value })}
              required
            >
              {categories.map((c) => (
                <option key={c.categoryId} value={c.categoryId}>
                  {c.categoryName}
                </option>
              ))}
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Price (INR)</label>
              <input
                type="number"
                step="0.01"
                min="1"
                placeholder="7999.00"
                value={productForm.price}
                onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Initial Stock</label>
              <input
                type="number"
                min="0"
                placeholder="25"
                value={productForm.stock}
                onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              rows="3"
              placeholder="Detailed description of features and materials"
              value={productForm.description}
              onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Image URLs (one URL per line)</label>
            <textarea
              rows="3"
              placeholder="https://images.unsplash.com/photo-..."
              value={productForm.imageUrls}
              onChange={(e) => setProductForm({ ...productForm, imageUrls: e.target.value })}
            />
          </div>
          <button type="submit" className="btn-warm" style={{ width: '100%' }} disabled={actionLoading}>
            {actionLoading ? 'Publishing...' : 'Add Footwear'}
          </button>
        </form>
      </Modal>

      {/* Logout Confirmation Dialog */}
      <Modal
        isOpen={logoutModalOpen}
        onClose={closeOverlayModal}
        title="Confirm Admin Logout"
      >
        <p style={{ color: '#5f4631', marginBottom: '1.25rem', lineHeight: 1.5 }}>
          Are you sure you want to log out of the Stepora Admin Dashboard?
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <button
            type="button"
            className="btn-warm-outline"
            onClick={closeOverlayModal}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn-warm-danger"
            style={{ padding: '0.55rem 1.15rem', fontSize: '0.88rem' }}
            onClick={handleConfirmLogout}
          >
            Yes, Logout
          </button>
        </div>
      </Modal>
    </div>
  );
}
