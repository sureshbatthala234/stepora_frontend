import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import { readCatalogCache, writeCatalogCache } from '../utils/catalogCache';
import {
  ShoppingCartSection,
  MyOrdersSection,
  OrderTrackingSection,
  WishlistSection,
  PaymentsSection,
  ReviewsSection,
  NotificationsSection,
  RecentlyViewedSection,
  RecommendedSection,
  UserResetPasswordSection,
} from '../components/user/UserServiceViews';
import '../styles/adminDashboard.css';
import '../styles/userStore.css';

const SIZES = ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'];
const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80';

const USER_SIDEBAR_ITEMS = [
  { id: 'shop', label: 'Products', icon: '👟' },
  { id: 'cart', label: 'Shopping Cart', icon: '🛒' },
  { id: 'orders', label: 'My Orders', icon: '📦' },
  { id: 'order-tracking', label: 'Order Tracking', icon: '🚚' },
  { id: 'wishlist', label: 'Wishlist', icon: '❤️' },
  { id: 'payments', label: 'Payments', icon: '💳' },
  { id: 'reviews', label: 'Reviews & Ratings', icon: '⭐' },
  { id: 'notifications', label: 'Notifications', icon: '🔔' },
  { id: 'recently-viewed', label: 'Recently Viewed', icon: '👀' },
  { id: 'recommended', label: 'Recommended', icon: '✨' },
  { id: 'reset-password', label: 'Reset Password', icon: '🔑' },
  { id: 'logout', label: 'Logout', icon: '🚪', authOnly: true },
];

const USER_TAB_ROUTES = {
  shop: '/',
  cart: '/user/cart',
  orders: '/user/myorder',
  'order-tracking': '/user/tracking',
  wishlist: '/user/wishlist',
  payments: '/user/payments',
  reviews: '/user/reviews',
  notifications: '/user/notifications',
  'recently-viewed': '/user/recently-viewed',
  recommended: '/user/recommended',
  'reset-password': '/user/profile',
};

export default function UserDashboard({ initialTab = 'shop' }) {
  const { user, isAdmin, loading: authLoading, cartCount, setCartCount, refreshCartCount, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [activeTab, setActiveTab] = useState(initialTab);
  // Single active overlay: 'mobile-sidebar' | 'logout' | null
  const [activeMenu, setActiveMenu] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const sidebarOpen = activeMenu === 'mobile-sidebar';
  const logoutModalOpen = activeMenu === 'logout';

  // Live catalog & user orders (instant hydration from session/memory cache on reload or return)
  const initialCatalog = readCatalogCache();
  const [categories, setCategories] = useState(() => initialCatalog?.categories || []);
  const [products, setProducts] = useState(() => initialCatalog?.products || []);
  const [orders, setOrders] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(() => !(initialCatalog?.products?.length > 0));
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [catalogError, setCatalogError] = useState('');

  // Shop block-level controls
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [sortBy, setSortBy] = useState('featured');

  // Right Product Details inspector
  const [selectedId, setSelectedId] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [detailTab, setDetailTab] = useState('overview');
  const [selectedSize, setSelectedSize] = useState('UK 8');
  const [adding, setAdding] = useState(false);
  const [addedMessage, setAddedMessage] = useState('');

  // Per-user persisted Wishlist, Recently Viewed, Notification Read Map
  const wishlistKey = `stepora_wishlist_${user || 'guest'}`;
  const recentKey = `stepora_recent_${user || 'guest'}`;
  const notifReadKey = `stepora_notif_read_${user || 'guest'}`;

  const [wishlistIds, setWishlistIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(wishlistKey) || '[]');
    } catch {
      return [];
    }
  });

  const [recentIds, setRecentIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(recentKey) || '[]');
    } catch {
      return [];
    }
  });

  const [readNotifMap, setReadNotifMap] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(notifReadKey) || '{}');
    } catch {
      return {};
    }
  });

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Reload persisted user lists if user changes
  useEffect(() => {
    try {
      setWishlistIds(JSON.parse(localStorage.getItem(wishlistKey) || '[]'));
    } catch {
      setWishlistIds([]);
    }
    try {
      setRecentIds(JSON.parse(localStorage.getItem(recentKey) || '[]'));
    } catch {
      setRecentIds([]);
    }
    try {
      setReadNotifMap(JSON.parse(localStorage.getItem(notifReadKey) || '{}'));
    } catch {
      setReadNotifMap({});
    }
  }, [wishlistKey, recentKey, notifReadKey]);

  // Coordinate overlays with ChatBox
  useEffect(() => {
    const handleCloseOverlays = (e) => {
      if (e.detail?.source !== 'user-dashboard') {
        setActiveMenu(null);
      }
    };
    window.addEventListener('stepora:close-overlays', handleCloseOverlays);
    return () => window.removeEventListener('stepora:close-overlays', handleCloseOverlays);
  }, []);

  useEffect(() => {
    if (activeMenu !== 'mobile-sidebar') return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setActiveMenu(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeMenu]);

  // Load categories + products (stale-while-revalidate when cached)
  const loadCatalog = useCallback(async () => {
    const cached = readCatalogCache();
    if (!cached?.products?.length) {
      setLoadingCatalog(true);
    }
    setCatalogError('');
    try {
      const [catRes, prodRes] = await Promise.all([
        api.get('/api/categories'),
        api.get('/api/products?page=0&size=200'),
      ]);
      const catList = catRes.data || [];
      const prodList = prodRes.data?.content || [];
      setCategories(catList);
      setProducts(prodList);
      writeCatalogCache(catList, prodList);

      const paramCat = searchParams.get('category');
      if (paramCat) {
        const match = catList.find(
          (c) => c.categoryName?.toLowerCase() === paramCat.toLowerCase()
        );
        if (match) setSelectedCategory(String(match.categoryId));
      }
    } catch (err) {
      if (!cached?.products?.length) {
        setCatalogError('Failed to load products. Please ensure the backend is running.');
      }
    } finally {
      setLoadingCatalog(false);
    }
  }, [searchParams]);

  const loadOrders = useCallback(async () => {
    if (!user || isAdmin) {
      setOrders([]);
      return;
    }
    setLoadingOrders(true);
    try {
      const res = await api.get('/api/orders');
      setOrders(res.data || []);
    } catch {
      setOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  }, [user]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const toggleMenu = (menuName) => {
    setActiveMenu((prev) => {
      const next = prev === menuName ? null : menuName;
      window.dispatchEvent(
        new CustomEvent('stepora:close-overlays', { detail: { source: 'user-dashboard' } })
      );
      return next;
    });
  };

  const navigateToTab = (tabId) => {
    setActiveMenu(null);
    setActiveTab(tabId);
    window.dispatchEvent(
      new CustomEvent('stepora:close-overlays', { detail: { source: 'user-dashboard' } })
    );
    const targetRoute = USER_TAB_ROUTES[tabId] || '/';
    if (location.pathname !== targetRoute) {
      navigate(targetRoute);
    }
  };

  const handleSidebarClick = (id) => {
    if (id === 'logout') {
      toggleMenu('logout');
      return;
    }
    const hadOpenMenu = activeMenu !== null;
    setActiveMenu(null);
    window.dispatchEvent(
      new CustomEvent('stepora:close-overlays', { detail: { source: 'user-dashboard' } })
    );

    if (!hadOpenMenu && activeTab === id && id !== 'shop') {
      navigateToTab('shop');
    } else {
      navigateToTab(id);
    }
  };

  const handleTopShortcutToggle = (targetTab) => {
    const hadOpenMenu = activeMenu !== null;
    setActiveMenu(null);
    window.dispatchEvent(
      new CustomEvent('stepora:close-overlays', { detail: { source: 'user-dashboard' } })
    );
    if (!hadOpenMenu && activeTab === targetTab) {
      navigateToTab('shop');
    } else {
      navigateToTab(targetTab);
    }
  };

  const handleConfirmLogout = async () => {
    await logout();
    setActiveMenu(null);
    navigate('/login');
  };

  // Filtered + Sorted Products for Shop block
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchCat =
        selectedCategory === 'ALL' || String(p.categoryId) === String(selectedCategory);
      const matchSearch =
        !q ||
        (p.name || '').toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.categoryName || '').toLowerCase().includes(q);
      return matchCat && matchSearch;
    });

    if (sortBy === 'price-asc') list.sort((a, b) => Number(a.price) - Number(b.price));
    else if (sortBy === 'price-desc') list.sort((a, b) => Number(b.price) - Number(a.price));
    else if (sortBy === 'name-asc') list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    return list;
  }, [products, selectedCategory, searchQuery, sortBy]);

  useEffect(() => {
    if (selectedId !== null && !filteredProducts.some((p) => p.id === selectedId)) {
      setSelectedId(null);
    }
  }, [filteredProducts, selectedId]);

  const selectedProduct = useMemo(
    () => filteredProducts.find((p) => p.id === selectedId) || null,
    [filteredProducts, selectedId]
  );

  useEffect(() => {
    if (!selectedId) {
      setDetailData(null);
      return;
    }
    let cancelled = false;
    setActiveImageIdx(0);
    setAddedMessage('');

    api
      .get(`/api/products/${selectedId}`)
      .then((res) => {
        if (!cancelled) setDetailData(res.data);
      })
      .catch(() => {
        if (!cancelled) setDetailData(null);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const recordRecentlyViewed = (productId) => {
    setRecentIds((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 12);
      localStorage.setItem(recentKey, JSON.stringify(next));
      return next;
    });
  };

  const handleSelectProduct = (product) => {
    setSelectedId(product.id);
    recordRecentlyViewed(product.id);
  };

  const handleToggleWishlist = (productId) => {
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      const next = exists ? prev.filter((id) => id !== productId) : [productId, ...prev];
      localStorage.setItem(wishlistKey, JSON.stringify(next));
      return next;
    });
  };

  const handleAddToCart = async (productObj = selectedProduct, size = selectedSize) => {
    if (!productObj) return;
    if (!user) {
      navigate('/login');
      return;
    }
    setAdding(true);
    setAddedMessage('');
    try {
      const res = await api.post('/api/cart/add', {
        productId: productObj.id,
        size,
        quantity: 1,
      });
      if (typeof res.data?.totalProducts === 'number') {
        setCartCount(res.data.totalProducts);
      } else {
        await refreshCartCount();
      }
      setAddedMessage('Added to cart!');
      setTimeout(() => setAddedMessage(''), 2500);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add item to cart');
    } finally {
      setAdding(false);
    }
  };

  const handleInspectFromOtherTab = (productId) => {
    setSelectedCategory('ALL');
    setSearchQuery('');
    setSelectedId(productId);
    recordRecentlyViewed(productId);
    setActiveTab('shop');
  };

  const wishlistProducts = useMemo(
    () => wishlistIds.map((id) => products.find((p) => p.id === id)).filter(Boolean),
    [wishlistIds, products]
  );

  const recentProducts = useMemo(() => {
    const mapped = recentIds.map((id) => products.find((p) => p.id === id)).filter(Boolean);
    return mapped.length > 0 ? mapped : products.slice(0, 4);
  }, [recentIds, products]);

  // Build user notifications from live orders + store alerts
  const notifications = useMemo(() => {
    const orderNotifs = (orders || []).slice(0, 6).map((o) => ({
      id: `order-${o.orderId}`,
      type: o.status === 'SUCCESS' ? 'PAYMENT' : 'ORDER',
      icon: o.status === 'SUCCESS' ? '✅' : o.status === 'PENDING' ? '⏳' : '⚠️',
      title: `Order #${o.orderId} — ${o.status}`,
      message:
        o.status === 'SUCCESS'
          ? `Payment verified for ₹${Number(o.totalAmount).toLocaleString('en-IN')}.`
          : `Current order status: ${o.status}.`,
      read: !!readNotifMap[`order-${o.orderId}`],
    }));

    const baseNotifs = [
      {
        id: 'offer-spring',
        type: 'OFFER',
        icon: '👟',
        title: 'Spring 2026 Footwear Collection Live',
        message: 'Explore fresh sneakers, running shoes, and handcrafted formals.',
        read: !!readNotifMap['offer-spring'],
      },
      ...(cartCount > 0
        ? [
            {
              id: 'cart-reminder',
              type: 'ORDER',
              icon: '🛒',
              title: `${cartCount} item(s) waiting in your Cart`,
              message: 'Complete checkout before popular UK sizes sell out.',
              read: !!readNotifMap['cart-reminder'],
            },
          ]
        : []),
    ];

    return [...orderNotifs, ...baseNotifs];
  }, [orders, cartCount, readNotifMap]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleToggleNotifRead = (id) => {
    setReadNotifMap((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      localStorage.setItem(notifReadKey, JSON.stringify(next));
      return next;
    });
  };

  const handleMarkAllRead = () => {
    const next = { ...readNotifMap };
    notifications.forEach((n) => {
      next[n.id] = true;
    });
    setReadNotifMap(next);
    localStorage.setItem(notifReadKey, JSON.stringify(next));
  };

  const formatINR = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);

  const galleryImages = useMemo(() => {
    const imgs = detailData?.images?.filter(Boolean) || [];
    if (imgs.length > 0) return imgs;
    if (selectedProduct?.firstImage) return [selectedProduct.firstImage];
    return [FALLBACK_IMG];
  }, [detailData, selectedProduct]);

  const activeHeroImage = galleryImages[activeImageIdx] || galleryImages[0] || FALLBACK_IMG;

  const visibleSidebarItems = USER_SIDEBAR_ITEMS.filter((item) => !item.authOnly || !!user);
  const activeItem =
    visibleSidebarItems.find((item) => item.id === activeTab) || visibleSidebarItems[0];

  const renderMainContent = () => {
    switch (activeTab) {
      case 'shop':
        return (
          <div className={`store-workspace ${selectedProduct ? 'has-detail' : ''}`}>
            {/* LEFT / FULL-WIDTH PANEL: Products 4-column Catalog */}
            <section className="store-panel">
              <div className="store-panel-header">
                <div className="store-title-group">
                  <h1 className="store-title">Products</h1>
                  <span className="store-count-label">({filteredProducts.length} items)</span>
                </div>

                <div className="store-header-actions">
                  <div className="store-search-wrap">
                    <span>🔍</span>
                    <input
                      type="text"
                      placeholder="Search footwear..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        style={{ background: 'transparent', color: '#8c6d52', fontSize: '0.8rem', fontWeight: 700, padding: '0 2px' }}
                        title="Clear search"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                  <select
                    className="store-sort-select"
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    aria-label="Filter by category"
                  >
                    <option value="ALL">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat.categoryId} value={String(cat.categoryId)}>
                        {cat.categoryName}
                      </option>
                    ))}
                  </select>

                  <select
                    className="store-sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    aria-label="Sort products"
                  >
                    <option value="featured">Sort by: Featured</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="name-asc">Name: A to Z</option>
                  </select>
                </div>
              </div>

              {/* Category Quick Pills */}
              <div className="store-filter-row">
                <div className="store-cat-pills">
                  <button
                    type="button"
                    className={`store-cat-pill ${selectedCategory === 'ALL' ? 'active' : ''}`}
                    onClick={() => setSelectedCategory('ALL')}
                  >
                    All Footwear
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.categoryId}
                      type="button"
                      className={`store-cat-pill ${
                        String(selectedCategory) === String(cat.categoryId) ? 'active' : ''
                      }`}
                      onClick={() =>
                        setSelectedCategory((prev) =>
                          String(prev) === String(cat.categoryId) ? 'ALL' : String(cat.categoryId)
                        )
                      }
                    >
                      {cat.categoryName}
                    </button>
                  ))}
                </div>
              </div>

              {loadingCatalog ? (
                <div style={{ textAlign: 'center', padding: '4rem 0', flex: 1 }}>
                  <div className="spinner" style={{ width: 38, height: 38 }} />
                  <p style={{ marginTop: '0.85rem', color: '#8c6d52', fontWeight: 600 }}>
                    Loading footwear catalog...
                  </p>
                </div>
              ) : catalogError ? (
                <div className="alert-box alert-danger">{catalogError}</div>
              ) : filteredProducts.length === 0 ? (
                <div className="empty-state" style={{ margin: '1rem 0' }}>
                  <div className="empty-state-icon">👟</div>
                  <h3 className="empty-state-title">No footwear found</h3>
                  <p className="empty-state-desc">
                    Try clearing your search or selecting another category.
                  </p>
                  <button
                    type="button"
                    className="btn-warm"
                    onClick={() => {
                      setSelectedCategory('ALL');
                      setSearchQuery('');
                    }}
                  >
                    Browse All Footwear
                  </button>
                </div>
              ) : (
                <>
                  <div className="store-products-scroll">
                    <div className="store-cards-grid">
                      {filteredProducts.map((product) => {
                        const isSelected = selectedProduct?.id === product.id;
                        const stockClass =
                          product.stock <= 0 ? 'out' : product.stock <= 5 ? 'low' : '';
                        const stockLabel =
                          product.stock <= 0 ? 'Out of stock' : `${product.stock} in stock`;

                        return (
                          <button
                            key={product.id}
                            type="button"
                            className={`store-shoe-card ${isSelected ? 'selected' : ''}`}
                            onClick={() => handleSelectProduct(product)}
                          >
                            <div className="store-shoe-thumb">
                              <img
                                src={product.firstImage || FALLBACK_IMG}
                                alt={product.name}
                                loading="lazy"
                              />
                              {product.categoryName && (
                                <span className="store-shoe-cat-tag">{product.categoryName}</span>
                              )}
                            </div>
                            <div className="store-shoe-body">
                              <div className="store-shoe-name" title={product.name}>
                                {product.name}
                              </div>
                              <div className="store-shoe-price">{formatINR(product.price)}</div>
                              <div className="store-shoe-meta">
                                <span>{product.brand}</span>
                                <span className={`store-stock-text ${stockClass}`}>
                                  {stockLabel}
                                </span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="store-pagination">
                    <span>
                      Showing all {filteredProducts.length} products
                    </span>
                  </div>
                </>
              )}
            </section>

            {/* RIGHT PANEL: Product Details Inspector (shown only when a product is clicked) */}
            {selectedProduct && (
              <aside className="store-panel detail-panel">
                <div className="detail-header">
                  <h2 className="detail-heading">Product Details</h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <button
                      type="button"
                      className="detail-view-link"
                      onClick={() => handleToggleWishlist(selectedProduct.id)}
                    >
                      {wishlistIds.includes(selectedProduct.id) ? '❤️ Saved' : '🤍 Save'}
                    </button>
                    <button
                      type="button"
                      className="detail-close-btn"
                      onClick={() => setSelectedId(null)}
                      title="Close Product Details"
                      aria-label="Close Product Details"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                <div className="detail-tabs">
                  <button
                    type="button"
                    className={`detail-tab ${detailTab === 'overview' ? 'active' : ''}`}
                    onClick={() => setDetailTab('overview')}
                  >
                    Description
                  </button>
                  <button
                    type="button"
                    className={`detail-tab ${detailTab === 'sizing' ? 'active' : ''}`}
                    onClick={() => setDetailTab('sizing')}
                  >
                    Sizes &amp; Stock
                  </button>
                  <button
                    type="button"
                    className={`detail-tab ${detailTab === 'shipping' ? 'active' : ''}`}
                    onClick={() => setDetailTab('shipping')}
                  >
                    Delivery
                  </button>
                </div>

                <div className="detail-scroll-body">
                  <div>
                    <div className="detail-hero-box">
                      <img src={activeHeroImage} alt={selectedProduct.name} />
                    </div>
                    {galleryImages.length > 1 && (
                      <div className="detail-thumbs">
                        {galleryImages.map((imgUrl, idx) => (
                          <button
                            key={imgUrl + idx}
                            type="button"
                            className={`detail-thumb-btn ${activeImageIdx === idx ? 'active' : ''}`}
                            onClick={() => setActiveImageIdx(idx)}
                          >
                            <img src={imgUrl} alt={`${selectedProduct.name} view ${idx + 1}`} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {detailTab === 'overview' && (
                    <div className="detail-info-box">
                      <div className="detail-meta-top">
                        <span className="detail-brand-pill">{selectedProduct.brand}</span>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#8c6d52' }}>
                          {selectedProduct.categoryName}
                        </span>
                      </div>
                      <div className="detail-product-name">{selectedProduct.name}</div>
                      <div className="detail-price-row">
                        <span className="detail-price">{formatINR(selectedProduct.price)}</span>
                        <span
                          className={`store-stock-text ${
                            selectedProduct.stock <= 0 ? 'out' : selectedProduct.stock <= 5 ? 'low' : ''
                          }`}
                          style={{ fontSize: '0.78rem' }}
                        >
                          {selectedProduct.stock > 0
                            ? `${selectedProduct.stock} units available`
                            : 'Out of Stock'}
                        </span>
                      </div>
                      <p className="detail-desc">
                        {detailData?.description ||
                          selectedProduct.description ||
                          'Crafted for all-day comfort and durable everyday traction.'}
                      </p>
                    </div>
                  )}

                  {detailTab === 'sizing' && (
                    <div className="detail-info-box">
                      <div className="detail-product-name">{selectedProduct.name}</div>
                      <p className="detail-desc">
                        Standard UK footwear sizing. Available stock:{' '}
                        <strong>{selectedProduct.stock}</strong> pair(s) ready to ship.
                      </p>
                      <div style={{ fontSize: '0.76rem', color: '#5f4631', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.35rem', paddingTop: '0.2rem' }}>
                        <span>• UK 6 — EU 40 / 25 cm</span>
                        <span>• UK 7 — EU 41 / 26 cm</span>
                        <span>• UK 8 — EU 42 / 26.5 cm</span>
                        <span>• UK 9 — EU 43 / 27.5 cm</span>
                        <span>• UK 10 — EU 44 / 28 cm</span>
                        <span>• UK 11 — EU 45 / 29 cm</span>
                      </div>
                    </div>
                  )}

                  {detailTab === 'shipping' && (
                    <div className="detail-info-box">
                      <div className="detail-product-name">Shipping &amp; Authenticity</div>
                      <p className="detail-desc">
                        • 100% authentic {selectedProduct.brand} footwear.<br />
                        • Free express dispatch within 24 hours.<br />
                        • 7-day easy size exchange &amp; verified Razorpay checkout.
                      </p>
                    </div>
                  )}

                  <div>
                    <div className="detail-section-label">Select UK Size ({selectedSize}):</div>
                    <div className="detail-size-grid">
                      {SIZES.map((size) => (
                        <button
                          key={size}
                          type="button"
                          className={`detail-size-pill ${selectedSize === size ? 'selected' : ''}`}
                          onClick={() => setSelectedSize(size)}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="detail-actions">
                  <button
                    type="button"
                    className="detail-btn-outline"
                    onClick={() => handleSidebarClick('cart')}
                  >
                    Go to Cart
                  </button>
                  <button
                    type="button"
                    className="detail-btn-primary"
                    disabled={adding || selectedProduct.stock <= 0}
                    onClick={() => handleAddToCart(selectedProduct, selectedSize)}
                  >
                    {adding ? (
                      <span className="spinner" style={{ width: '16px', height: '16px' }} />
                    ) : addedMessage ? (
                      <span>✓ {addedMessage}</span>
                    ) : selectedProduct.stock <= 0 ? (
                      <span>Sold Out</span>
                    ) : (
                      <>
                        <span>🛒</span>
                        <span>Add to Cart</span>
                      </>
                    )}
                  </button>
                </div>
              </aside>
            )}
          </div>
        );

      case 'cart':
        return (
          <ShoppingCartSection
            user={user}
            products={products}
            categories={categories}
            onNavigateTab={navigateToTab}
            onCartUpdated={async () => {
              await refreshCartCount();
              await loadOrders();
            }}
          />
        );

      case 'orders':
        return <MyOrdersSection user={user} orders={orders} loading={loadingOrders} />;

      case 'order-tracking':
        return <OrderTrackingSection user={user} orders={orders} loading={loadingOrders} />;

      case 'wishlist':
        return (
          <WishlistSection
            wishlistProducts={wishlistProducts}
            categories={categories}
            onToggleWishlist={handleToggleWishlist}
            onQuickAddToCart={(p) => handleAddToCart(p, 'UK 8')}
            onInspectProduct={handleInspectFromOtherTab}
          />
        );

      case 'payments':
        return <PaymentsSection user={user} orders={orders} loading={loadingOrders} />;

      case 'reviews':
        return <ReviewsSection products={products} user={user} />;

      case 'notifications':
        return (
          <NotificationsSection
            notifications={notifications}
            onToggleRead={handleToggleNotifRead}
            onMarkAllRead={handleMarkAllRead}
          />
        );

      case 'recently-viewed':
        return (
          <RecentlyViewedSection
            recentProducts={recentProducts}
            categories={categories}
            onInspectProduct={handleInspectFromOtherTab}
            onQuickAddToCart={(p) => handleAddToCart(p, 'UK 8')}
          />
        );

      case 'recommended':
        return (
          <RecommendedSection
            products={products}
            categories={categories}
            onInspectProduct={handleInspectFromOtherTab}
            onQuickAddToCart={(p) => handleAddToCart(p, 'UK 8')}
          />
        );

      case 'reset-password':
        return <UserResetPasswordSection user={user} />;

      default:
        return null;
    }
  };

  if (authLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', background: '#f6ede2' }}>
        <div className="spinner" style={{ width: '40px', height: '40px' }} />
      </div>
    );
  }

  if (isAdmin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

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

          <button
            type="button"
            className="admin-brand"
            style={{ background: 'transparent', padding: 0 }}
            onClick={() => handleSidebarClick('shop')}
          >
            <div className="admin-brand-badge">👟</div>
            <span>Stepora</span>
          </button>

          <div className="admin-topbar-divider" />

          <div className="admin-topbar-title">
            <span>⊞</span>
            <span>Storefront &bull; {activeItem.label}</span>
          </div>
        </div>

        <div className="admin-topbar-right">
          <div className="admin-search-box">
            <span>🔍</span>
            <input
              type="text"
              placeholder="Search footwear..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeTab !== 'shop') setActiveTab('shop');
              }}
            />
          </div>

          <button
            type="button"
            className="admin-notif-btn"
            title="Shopping Cart"
            onClick={() => handleTopShortcutToggle('cart')}
          >
            <span>🛒</span>
            {cartCount > 0 && (
              <span className="admin-cart-count-badge" aria-label={`${cartCount} items in cart`}>
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            className="admin-notif-btn"
            title="Notifications"
            onClick={() => handleTopShortcutToggle('notifications')}
          >
            <span>🔔</span>
            {unreadCount > 0 && <span className="admin-notif-dot" />}
          </button>

          {user ? (
            <div className="admin-profile-pill">
              <div className="admin-profile-trigger" style={{ cursor: 'default' }}>
                <span className="admin-avatar-circle">
                  {user.charAt(0).toUpperCase()}
                </span>
                <span>{user}</span>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '0.45rem' }}>
              <Link to="/login" className="nav-link">
                Login
              </Link>
              <Link to="/register" className="nav-link">
                Register
              </Link>
            </div>
          )}

          {isAdmin && (
            <Link
              to="/admin/dashboard"
              className="nav-link"
              style={{
                background: 'linear-gradient(135deg, #d79f59 0%, #b87b33 100%)',
                color: '#fffdf9',
              }}
            >
              <span>Admin</span>
            </Link>
          )}
        </div>
      </header>

      {/* 2. Body: Fixed Left Sidebar + Dynamic Main Content */}
      <div className="admin-body">
        <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
          <nav className="admin-nav-list">
            {visibleSidebarItems.map((item) => (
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
                {(user || 'G').charAt(0).toUpperCase()}
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="admin-sidebar-username">{user || 'Guest Shopper'}</div>
                <div className="admin-sidebar-role">
                  {user ? 'Customer Account' : 'Sign in to checkout'}
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* 3. Dynamic Main Content Area */}
        <main className="admin-main" key={activeTab}>
          {renderMainContent()}
        </main>
      </div>

      {/* Logout Confirmation Dialog */}
      <Modal
        isOpen={logoutModalOpen}
        onClose={() => setActiveMenu(null)}
        title="Confirm Logout"
      >
        <p style={{ color: '#5f4631', marginBottom: '1.25rem', lineHeight: 1.5 }}>
          Are you sure you want to log out of your Stepora account?
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <button
            type="button"
            className="btn-warm-outline"
            onClick={() => setActiveMenu(null)}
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
