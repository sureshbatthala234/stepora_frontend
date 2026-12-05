import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=300&auto=format&fit=crop&q=80';

const formatINR = (val) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);

const matchesDateRange = (isoDate, range) => {
  if (range === 'ALL' || !isoDate) return true;
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return true;
  const now = new Date();
  const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);

  if (range === 'TODAY') {
    return d.toDateString() === now.toDateString();
  }
  if (range === 'WEEK') return diffDays <= 7;
  if (range === 'MONTH') return diffDays <= 30;
  if (range === 'YEAR') return d.getFullYear() === now.getFullYear();
  return true;
};

function SignInRequiredCard({ title, message }) {
  return (
    <div className="warm-card full-height" style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center', padding: '3rem 1.5rem' }}>
      <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>🔒</div>
      <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#362210', marginBottom: '0.4rem' }}>
        {title}
      </h3>
      <p style={{ color: '#8c6d52', fontSize: '0.9rem', maxWidth: '420px', marginBottom: '1.25rem' }}>
        {message}
      </p>
      <div style={{ display: 'flex', gap: '0.75rem' }}>
        <Link to="/login" className="btn-warm">
          Sign In
        </Link>
        <Link to="/register" className="btn-warm-outline">
          Create Account
        </Link>
      </div>
    </div>
  );
}

/* =====================================================================
   1. SHOPPING CART SECTION (Category + Sort Dropdowns)
   ===================================================================== */
export function ShoppingCartSection({
  user,
  products,
  categories,
  onNavigateTab,
  onCartUpdated,
}) {
  const { setCartCount } = useAuth();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [error, setError] = useState('');
  const [paymentSuccess, setPaymentSuccess] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('DEFAULT');

  const fetchCart = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/api/cart');
      setCart(res.data);
    } catch (err) {
      setError('Failed to load shopping cart.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const productCategoryMap = useMemo(() => {
    const map = {};
    (products || []).forEach((p) => {
      map[p.id] = { categoryId: p.categoryId, categoryName: p.categoryName };
    });
    return map;
  }, [products]);

  const handleUpdateQty = async (cartItemId, newQty) => {
    try {
      const res = await api.put('/api/cart/update', { cartItemId, quantity: newQty });
      setCart(res.data);
      if (typeof res.data?.totalProducts === 'number') {
        setCartCount(res.data.totalProducts);
      }
      if (onCartUpdated) await onCartUpdated();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update quantity');
    }
  };

  const handleRemove = async (cartItemId) => {
    try {
      const res = await api.delete(`/api/cart/remove?cartItemId=${cartItemId}`);
      setCart(res.data);
      if (typeof res.data?.totalProducts === 'number') {
        setCartCount(res.data.totalProducts);
      }
      if (onCartUpdated) await onCartUpdated();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove item');
    }
  };

  const handleCheckout = async () => {
    if (!cart?.items?.length) return;
    setCheckoutLoading(true);
    setError('');
    try {
      const createRes = await api.post('/api/payment/create');
      const { orderId, razorpayOrderId, amountInPaise, keyId } = createRes.data;
      if (typeof window.Razorpay === 'undefined') {
        throw new Error('Razorpay SDK failed to load.');
      }

      const rzp = new window.Razorpay({
        key: keyId,
        amount: amountInPaise,
        currency: 'INR',
        name: 'Stepora',
        description: `Order ${orderId}`,
        order_id: razorpayOrderId,
        handler: async (response) => {
          try {
            const verifyRes = await api.post('/api/payment/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            if (onCartUpdated) await onCartUpdated();
            setPaymentSuccess(verifyRes.data.message || 'Payment successful!');
            await fetchCart();
            setTimeout(() => onNavigateTab('orders'), 1500);
          } catch (verifyErr) {
            alert(verifyErr.response?.data?.message || 'Payment verification failed');
          } finally {
            setCheckoutLoading(false);
          }
        },
        prefill: {
          name: user || 'Customer',
          email: `${user || 'customer'}@example.com`,
          contact: '9999999999',
        },
        theme: { color: '#8b5624' },
        modal: { ondismiss: () => setCheckoutLoading(false) },
      });

      rzp.on('payment.failed', (resp) => {
        setError(resp.error?.description || 'Payment failed');
        setCheckoutLoading(false);
      });
      rzp.open();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Checkout failed.');
      setCheckoutLoading(false);
    }
  };

  const rawItems = useMemo(() => cart?.items || [], [cart]);
  const filteredItems = useMemo(() => {
    const list = rawItems.filter((item) => {
      if (categoryFilter === 'ALL') return true;
      const meta = productCategoryMap[item.productId];
      return String(meta?.categoryId || '') === String(categoryFilter);
    });
    if (sortBy === 'PRICE_ASC') list.sort((a, b) => Number(a.price) - Number(b.price));
    else if (sortBy === 'PRICE_DESC') list.sort((a, b) => Number(b.price) - Number(a.price));
    else if (sortBy === 'QTY_DESC') list.sort((a, b) => b.quantity - a.quantity);
    return list;
  }, [rawItems, categoryFilter, sortBy, productCategoryMap]);

  if (!user) {
    return (
      <SignInRequiredCard
        title="Sign in to view your Shopping Cart"
        message="Keep track of your selected footwear sizes and complete secure checkout."
      />
    );
  }

  return (
    <div className="admin-page-grid full-height" style={{ gridTemplateColumns: '1.6fr 0.85fr' }}>
      <div className="warm-card full-height">
        <div className="warm-card-header" style={{ flexWrap: 'wrap' }}>
          <div className="warm-card-title">
            <span>🛒</span>
            <span>Shopping Cart ({filteredItems.length})</span>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <select
              className="warm-pill-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c.categoryId} value={c.categoryId}>
                  {c.categoryName}
                </option>
              ))}
            </select>
            <select
              className="warm-pill-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="DEFAULT">Sort: Default</option>
              <option value="PRICE_ASC">Price: Low to High</option>
              <option value="PRICE_DESC">Price: High to Low</option>
              <option value="QTY_DESC">Quantity: High to Low</option>
            </select>
          </div>
        </div>

        {error && <div className="alert-box alert-danger">{error}</div>}
        {paymentSuccess && <div className="alert-box alert-success">{paymentSuccess}</div>}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem 0' }}>
            <div className="spinner" style={{ width: 32, height: 32 }} />
          </div>
        ) : filteredItems.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#8c6d52' }}>
            <div style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>🛒</div>
            <p style={{ fontWeight: 700, color: '#362210', marginBottom: '0.35rem' }}>
              {rawItems.length === 0 ? 'Your cart is empty' : 'No cart items match this category'}
            </p>
            <button type="button" className="btn-warm" style={{ marginTop: '0.5rem' }} onClick={() => onNavigateTab('shop')}>
              Explore Footwear
            </button>
          </div>
        ) : (
          <div className="admin-scroll-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {filteredItems.map((item) => (
              <div
                key={item.cartItemId}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.85rem',
                  padding: '0.75rem',
                  borderRadius: '12px',
                  border: '1px solid #eadcc9',
                  background: '#fdfaf5',
                }}
              >
                <img
                  src={item.image || FALLBACK_IMG}
                  alt={item.name}
                  style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover', background: '#f5ebdd' }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#8b5624', textTransform: 'uppercase' }}>
                    {item.brand}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#362210' }}>{item.name}</div>
                  <div style={{ fontSize: '0.78rem', color: '#8c6d52' }}>
                    Size: <strong>{item.size}</strong> &bull; {formatINR(item.price)} each
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <button
                    type="button"
                    className="btn-warm-outline"
                    style={{ padding: '0.2rem 0.6rem' }}
                    disabled={item.quantity <= 1}
                    onClick={() => handleUpdateQty(item.cartItemId, item.quantity - 1)}
                  >
                    -
                  </button>
                  <span style={{ fontWeight: 700, minWidth: 20, textAlign: 'center' }}>{item.quantity}</span>
                  <button
                    type="button"
                    className="btn-warm-outline"
                    style={{ padding: '0.2rem 0.6rem' }}
                    onClick={() => handleUpdateQty(item.cartItemId, item.quantity + 1)}
                  >
                    +
                  </button>
                </div>
                <div style={{ fontWeight: 800, color: '#6a3d14', minWidth: 78, textAlign: 'right' }}>
                  {formatINR(item.itemTotal)}
                </div>
                <button
                  type="button"
                  className="btn-warm-danger"
                  onClick={() => handleRemove(item.cartItemId)}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="warm-card" style={{ height: 'fit-content' }}>
        <div className="warm-card-header">
          <div className="warm-card-title">
            <span>🧾</span>
            <span>Order Summary</span>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.88rem', color: '#5f4631' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Subtotal ({cart?.totalProducts ?? rawItems.reduce((sum, it) => sum + (it.quantity || 0), 0)} items)</span>
            <strong>{formatINR(cart?.subtotal ?? 0)}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Shipping</span>
            <span style={{ color: '#15803d', fontWeight: 700 }}>FREE</span>
          </div>
          <div style={{ borderTop: '1px solid #eadcc9', paddingTop: '0.65rem', display: 'flex', justifyContent: 'space-between', fontSize: '1.08rem', fontWeight: 800, color: '#362210' }}>
            <span>Total</span>
            <span>{formatINR(cart?.total ?? cart?.subtotal ?? 0)}</span>
          </div>
        </div>
        <button
          type="button"
          className="btn-warm"
          style={{ width: '100%', marginTop: '1rem', padding: '0.7rem 1rem' }}
          disabled={checkoutLoading || rawItems.length === 0}
          onClick={handleCheckout}
        >
          {checkoutLoading ? 'Opening Razorpay...' : 'Proceed to Checkout'}
        </button>
      </div>
    </div>
  );
}

/* =====================================================================
   2. MY ORDERS SECTION (Order Status + Date Range Dropdowns)
   ===================================================================== */
export function MyOrdersSection({ user, orders, loading }) {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateRange, setDateRange] = useState('ALL');

  if (!user) {
    return (
      <SignInRequiredCard
        title="Sign in to view My Orders"
        message="Check your past purchases, invoices, and verified Razorpay order history."
      />
    );
  }

  const filtered = (orders || []).filter((o) => {
    const matchStatus = statusFilter === 'ALL' || o.status === statusFilter;
    const matchDate = matchesDateRange(o.createdAt, dateRange);
    return matchStatus && matchDate;
  });

  return (
    <div className="warm-card full-height">
      <div className="warm-card-header" style={{ flexWrap: 'wrap' }}>
        <div className="warm-card-title">
          <span>📦</span>
          <span>My Orders ({filtered.length})</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <select
            className="warm-pill-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="SUCCESS">SUCCESS</option>
            <option value="PENDING">PENDING</option>
            <option value="FAILED">FAILED</option>
          </select>
          <select
            className="warm-pill-select"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
          >
            <option value="ALL">All Time</option>
            <option value="TODAY">Today</option>
            <option value="WEEK">Last 7 Days</option>
            <option value="MONTH">Last 30 Days</option>
            <option value="YEAR">This Year</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem 0' }}>
          <div className="spinner" style={{ width: 32, height: 32 }} />
        </div>
      ) : (
        <div className="warm-table-wrap">
          <table className="warm-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Items</th>
                <th>Order Date</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.orderId}>
                  <td><strong>#{o.orderId}</strong></td>
                  <td>
                    {(o.items || []).map((it) => `${it.productName} (${it.size} × ${it.quantity})`).join(', ') || 'Order items'}
                  </td>
                  <td>{o.createdAt ? new Date(o.createdAt).toLocaleString() : '—'}</td>
                  <td><strong>{formatINR(o.totalAmount)}</strong></td>
                  <td>
                    <span className={`status-dot ${o.status === 'SUCCESS' ? 'online' : o.status === 'PENDING' ? 'pending' : 'inactive'}`}>
                      {o.status}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', color: '#8c6d52', padding: '2rem' }}>
                    No orders match the selected status and date range.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* =====================================================================
   3. ORDER TRACKING SECTION (Delivery Status + Order Date Dropdowns)
   ===================================================================== */
export function OrderTrackingSection({ user, orders, loading }) {
  const [deliveryFilter, setDeliveryFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('ALL');

  if (!user) {
    return (
      <SignInRequiredCard
        title="Sign in to track your deliveries"
        message="Follow real-time fulfillment and delivery progress for every Stepora order."
      />
    );
  }

  const getDeliveryState = (status) => {
    if (status === 'SUCCESS') return 'DELIVERED';
    if (status === 'PENDING') return 'IN_TRANSIT';
    return 'CANCELLED';
  };

  const filtered = (orders || []).filter((o) => {
    const state = getDeliveryState(o.status);
    const matchDelivery = deliveryFilter === 'ALL' || state === deliveryFilter;
    const matchDate = matchesDateRange(o.createdAt, dateFilter);
    return matchDelivery && matchDate;
  });

  return (
    <div className="warm-card full-height">
      <div className="warm-card-header" style={{ flexWrap: 'wrap' }}>
        <div className="warm-card-title">
          <span>🚚</span>
          <span>Order Tracking ({filtered.length})</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <select
            className="warm-pill-select"
            value={deliveryFilter}
            onChange={(e) => setDeliveryFilter(e.target.value)}
          >
            <option value="ALL">All Delivery Statuses</option>
            <option value="DELIVERED">Delivered</option>
            <option value="IN_TRANSIT">Processing / In Transit</option>
            <option value="CANCELLED">Failed / Halted</option>
          </select>
          <select
            className="warm-pill-select"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          >
            <option value="ALL">All Order Dates</option>
            <option value="TODAY">Today</option>
            <option value="WEEK">Last 7 Days</option>
            <option value="MONTH">Last 30 Days</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem 0' }}>
          <div className="spinner" style={{ width: 32, height: 32 }} />
        </div>
      ) : (
        <div className="admin-scroll-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {filtered.map((o) => {
            const state = getDeliveryState(o.status);
            const steps = ['Order Placed', 'Payment Verified', 'Dispatched', 'Delivered'];
            const activeStepIdx = state === 'DELIVERED' ? 3 : state === 'IN_TRANSIT' ? 1 : 0;

            return (
              <div
                key={o.orderId}
                style={{
                  border: '1px solid #eadcc9',
                  borderRadius: '14px',
                  padding: '0.9rem 1rem',
                  background: '#fdfaf5',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <strong style={{ color: '#362210' }}>Order #{o.orderId}</strong>
                    <span style={{ fontSize: '0.78rem', color: '#8c6d52', marginLeft: '0.6rem' }}>
                      {o.createdAt ? new Date(o.createdAt).toLocaleDateString() : ''}
                    </span>
                  </div>
                  <span className={`status-dot ${state === 'DELIVERED' ? 'online' : state === 'IN_TRANSIT' ? 'pending' : 'inactive'}`}>
                    {state === 'DELIVERED' ? 'Delivered' : state === 'IN_TRANSIT' ? 'Processing / In Transit' : 'Payment Failed'}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '0.5rem' }}>
                  {steps.map((label, idx) => {
                    const done = idx <= activeStepIdx;
                    return (
                      <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <div style={{ height: 6, borderRadius: 9999, background: done ? '#8b5624' : '#eadcc9' }} />
                        <span style={{ fontSize: '0.74rem', fontWeight: done ? 700 : 500, color: done ? '#362210' : '#8c6d52' }}>
                          {label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div style={{ textAlign: 'center', padding: '2.5rem', color: '#8c6d52' }}>
              No orders match the selected delivery status and date.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* =====================================================================
   4. WISHLIST SECTION (Category + Sorting Dropdowns)
   ===================================================================== */
export function WishlistSection({
  wishlistProducts,
  categories,
  onToggleWishlist,
  onQuickAddToCart,
  onInspectProduct,
}) {
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('RECENT');

  const filtered = useMemo(() => {
    const list = (wishlistProducts || []).filter(
      (p) => categoryFilter === 'ALL' || String(p.categoryId) === String(categoryFilter)
    );
    if (sortBy === 'PRICE_ASC') list.sort((a, b) => Number(a.price) - Number(b.price));
    else if (sortBy === 'PRICE_DESC') list.sort((a, b) => Number(b.price) - Number(a.price));
    else if (sortBy === 'NAME_ASC') list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    return list;
  }, [wishlistProducts, categoryFilter, sortBy]);

  return (
    <div className="warm-card full-height">
      <div className="warm-card-header" style={{ flexWrap: 'wrap' }}>
        <div className="warm-card-title">
          <span>❤️</span>
          <span>Wishlist ({filtered.length})</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <select
            className="warm-pill-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c.categoryId} value={c.categoryId}>
                {c.categoryName}
              </option>
            ))}
          </select>
          <select
            className="warm-pill-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="RECENT">Sort: Recently Saved</option>
            <option value="PRICE_ASC">Price: Low to High</option>
            <option value="PRICE_DESC">Price: High to Low</option>
            <option value="NAME_ASC">Name: A to Z</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#8c6d52' }}>
          <div style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>🤍</div>
          <p style={{ fontWeight: 700, color: '#362210' }}>No wishlist items found</p>
          <p style={{ fontSize: '0.84rem', marginTop: '0.25rem' }}>
            Save any pair from the Products inspector to compare and buy later.
          </p>
        </div>
      ) : (
        <div className="admin-scroll-body">
          <div className="store-cards-grid">
            {filtered.map((p) => (
              <div key={p.id} className="store-shoe-card" style={{ cursor: 'default' }}>
                <div className="store-shoe-thumb" style={{ cursor: 'pointer' }} onClick={() => onInspectProduct(p.id)}>
                  <img src={p.firstImage || FALLBACK_IMG} alt={p.name} />
                  {p.categoryName && <span className="store-shoe-cat-tag">{p.categoryName}</span>}
                </div>
                <div className="store-shoe-body">
                  <div className="store-shoe-name" title={p.name}>{p.name}</div>
                  <div className="store-shoe-price">{formatINR(p.price)}</div>
                  <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.45rem' }}>
                    <button
                      type="button"
                      className="btn-warm"
                      style={{ flex: 1, padding: '0.38rem 0.5rem', fontSize: '0.74rem' }}
                      disabled={p.stock <= 0}
                      onClick={() => onQuickAddToCart(p)}
                    >
                      Add to Cart
                    </button>
                    <button
                      type="button"
                      className="btn-warm-danger"
                      style={{ padding: '0.38rem 0.55rem', fontSize: '0.74rem' }}
                      onClick={() => onToggleWishlist(p.id)}
                      title="Remove from wishlist"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* =====================================================================
   5. PAYMENTS SECTION (Method + Status + Date Range Dropdowns)
   ===================================================================== */
export function PaymentsSection({ user, orders, loading }) {
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateRange, setDateRange] = useState('ALL');

  if (!user) {
    return (
      <SignInRequiredCard
        title="Sign in to view Payments"
        message="Access your Razorpay transaction receipts and payment status records."
      />
    );
  }

  const paymentRows = (orders || []).map((o, idx) => ({
    orderId: o.orderId,
    paymentId: o.razorpayPaymentId || `RZP-${o.orderId}`,
    method: o.razorpayPaymentId ? ['Razorpay', 'UPI', 'Card'][idx % 3] : 'Razorpay',
    status: o.status || 'PENDING',
    amount: o.totalAmount,
    date: o.createdAt,
  }));

  const filtered = paymentRows.filter((row) => {
    const matchMethod = methodFilter === 'ALL' || row.method === methodFilter;
    const matchStatus = statusFilter === 'ALL' || row.status === statusFilter;
    const matchDate = matchesDateRange(row.date, dateRange);
    return matchMethod && matchStatus && matchDate;
  });

  return (
    <div className="warm-card full-height">
      <div className="warm-card-header" style={{ flexWrap: 'wrap' }}>
        <div className="warm-card-title">
          <span>💳</span>
          <span>Payments ({filtered.length})</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <select className="warm-pill-select" value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)}>
            <option value="ALL">All Methods</option>
            <option value="Razorpay">Razorpay</option>
            <option value="UPI">UPI</option>
            <option value="Card">Card</option>
          </select>
          <select className="warm-pill-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="SUCCESS">SUCCESS</option>
            <option value="PENDING">PENDING</option>
            <option value="FAILED">FAILED</option>
          </select>
          <select className="warm-pill-select" value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
            <option value="ALL">All Time</option>
            <option value="TODAY">Today</option>
            <option value="WEEK">Last 7 Days</option>
            <option value="MONTH">Last 30 Days</option>
            <option value="YEAR">This Year</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem 0' }}>
          <div className="spinner" style={{ width: 32, height: 32 }} />
        </div>
      ) : (
        <div className="warm-table-wrap">
          <table className="warm-table">
            <thead>
              <tr>
                <th>Payment ID</th>
                <th>Order</th>
                <th>Method</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.orderId}>
                  <td><code>{r.paymentId}</code></td>
                  <td><strong>#{r.orderId}</strong></td>
                  <td>{r.method}</td>
                  <td>{r.date ? new Date(r.date).toLocaleString() : '—'}</td>
                  <td><strong>{formatINR(r.amount)}</strong></td>
                  <td>
                    <span className={`status-dot ${r.status === 'SUCCESS' ? 'online' : r.status === 'PENDING' ? 'pending' : 'inactive'}`}>
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', color: '#8c6d52', padding: '2rem' }}>
                    No payments match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* =====================================================================
   6. REVIEWS & RATINGS SECTION (Star Rating + Review Status Dropdowns)
   ===================================================================== */
export function ReviewsSection({ products, user }) {
  const storageKey = `stepora_reviews_${user || 'guest'}`;
  const [reviews, setReviews] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      {
        id: 'rev-1',
        productName: "Nike Air Force 1 '07",
        rating: 5,
        status: 'VERIFIED',
        comment: 'Crisp leather finish and super comfortable cushioning for daily wear.',
        date: new Date().toISOString(),
      },
      {
        id: 'rev-2',
        productName: 'Clarks Oxford Cap-Toe Derby',
        rating: 4,
        status: 'PUBLISHED',
        comment: 'Elegant formal look, fits true to UK size.',
        date: new Date(Date.now() - 86400000 * 3).toISOString(),
      },
    ];
  });

  const [starFilter, setStarFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [newReview, setNewReview] = useState({
    productName: products[0]?.name || '',
    rating: 5,
    comment: '',
  });

  useEffect(() => {
    if (!newReview.productName && products.length > 0) {
      setNewReview((prev) => ({ ...prev, productName: products[0].name }));
    }
  }, [products, newReview.productName]);

  const handleAddReview = (e) => {
    e.preventDefault();
    if (!newReview.comment.trim()) return;
    const entry = {
      id: `rev-${Date.now()}`,
      productName: newReview.productName || 'Stepora Footwear',
      rating: Number(newReview.rating),
      status: user ? 'VERIFIED' : 'PENDING',
      comment: newReview.comment.trim(),
      date: new Date().toISOString(),
    };
    const updated = [entry, ...reviews];
    setReviews(updated);
    localStorage.setItem(storageKey, JSON.stringify(updated));
    setNewReview((prev) => ({ ...prev, comment: '' }));
  };

  const filtered = reviews.filter((r) => {
    const matchStars = starFilter === 'ALL' || Number(r.rating) === Number(starFilter);
    const matchStatus = statusFilter === 'ALL' || r.status === statusFilter;
    return matchStars && matchStatus;
  });

  return (
    <div className="admin-page-grid full-height" style={{ gridTemplateColumns: '1.45fr 0.95fr' }}>
      <div className="warm-card full-height">
        <div className="warm-card-header" style={{ flexWrap: 'wrap' }}>
          <div className="warm-card-title">
            <span>⭐</span>
            <span>Reviews &amp; Ratings ({filtered.length})</span>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <select className="warm-pill-select" value={starFilter} onChange={(e) => setStarFilter(e.target.value)}>
              <option value="ALL">All Star Ratings</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>
            <select className="warm-pill-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All Review Statuses</option>
              <option value="VERIFIED">Verified Purchase</option>
              <option value="PUBLISHED">Published</option>
              <option value="PENDING">Pending Review</option>
            </select>
          </div>
        </div>

        <div className="admin-scroll-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          {filtered.map((r) => (
            <div key={r.id} style={{ border: '1px solid #eadcc9', borderRadius: '12px', padding: '0.75rem 0.9rem', background: '#fdfaf5' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                <strong style={{ color: '#362210', fontSize: '0.9rem' }}>{r.productName}</strong>
                <span className={`status-dot ${r.status === 'VERIFIED' ? 'online' : r.status === 'PUBLISHED' ? 'online' : 'pending'}`}>
                  {r.status}
                </span>
              </div>
              <div style={{ color: '#c78338', fontSize: '0.85rem', marginBottom: '0.25rem' }}>
                {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}
              </div>
              <p style={{ fontSize: '0.84rem', color: '#5f4631', lineHeight: 1.45 }}>{r.comment}</p>
            </div>
          ))}
          {filtered.length === 0 && (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#8c6d52' }}>
              No reviews match the selected rating and status.
            </div>
          )}
        </div>
      </div>

      <div className="warm-card" style={{ height: 'fit-content' }}>
        <div className="warm-card-header">
          <div className="warm-card-title">
            <span>✍️</span>
            <span>Write a Review</span>
          </div>
        </div>
        <form onSubmit={handleAddReview}>
          <div className="form-group">
            <label className="form-label">Select Footwear</label>
            <select
              value={newReview.productName}
              onChange={(e) => setNewReview({ ...newReview, productName: e.target.value })}
            >
              {products.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Star Rating</label>
            <select
              value={newReview.rating}
              onChange={(e) => setNewReview({ ...newReview, rating: e.target.value })}
            >
              <option value="5">5 Stars — Excellent</option>
              <option value="4">4 Stars — Good</option>
              <option value="3">3 Stars — Average</option>
              <option value="2">2 Stars — Fair</option>
              <option value="1">1 Star — Poor</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Your Review</label>
            <textarea
              rows="3"
              placeholder="Share comfort, sizing, and quality feedback..."
              value={newReview.comment}
              onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
              required
            />
          </div>
          <button type="submit" className="btn-warm" style={{ width: '100%' }}>
            Submit Review
          </button>
        </form>
      </div>
    </div>
  );
}

/* =====================================================================
   7. NOTIFICATIONS SECTION (Type + Read/Unread Dropdowns)
   ===================================================================== */
export function NotificationsSection({ notifications, onToggleRead, onMarkAllRead }) {
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [readFilter, setReadFilter] = useState('ALL');

  const filtered = (notifications || []).filter((n) => {
    const matchType = typeFilter === 'ALL' || n.type === typeFilter;
    const matchRead =
      readFilter === 'ALL' ||
      (readFilter === 'UNREAD' && !n.read) ||
      (readFilter === 'READ' && n.read);
    return matchType && matchRead;
  });

  return (
    <div className="warm-card full-height">
      <div className="warm-card-header" style={{ flexWrap: 'wrap' }}>
        <div className="warm-card-title">
          <span>🔔</span>
          <span>Notifications ({filtered.length})</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <select className="warm-pill-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="ALL">All Types</option>
            <option value="ORDER">Order Updates</option>
            <option value="PAYMENT">Payments</option>
            <option value="OFFER">Offers &amp; Arrivals</option>
          </select>
          <select className="warm-pill-select" value={readFilter} onChange={(e) => setReadFilter(e.target.value)}>
            <option value="ALL">All (Read &amp; Unread)</option>
            <option value="UNREAD">Unread</option>
            <option value="READ">Read</option>
          </select>
          <button type="button" className="btn-warm-outline" onClick={onMarkAllRead}>
            Mark All Read
          </button>
        </div>
      </div>

      <div className="activity-list">
        {filtered.map((n) => (
          <div
            key={n.id}
            className="activity-item"
            style={{
              background: n.read ? 'transparent' : '#fbf4ea',
              borderRadius: '10px',
              padding: '0.65rem 0.75rem',
            }}
          >
            <div className="activity-left">
              <div className="activity-icon">{n.icon}</div>
              <div>
                <div className="activity-title">{n.title}</div>
                <div className="activity-time">{n.message}</div>
              </div>
            </div>
            <button
              type="button"
              className="btn-warm-outline"
              style={{ fontSize: '0.74rem', padding: '0.28rem 0.7rem' }}
              onClick={() => onToggleRead(n.id)}
            >
              {n.read ? 'Mark Unread' : 'Mark Read'}
            </button>
          </div>
        ))}
        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: '2.5rem', color: '#8c6d52' }}>
            No notifications match the selected type and status.
          </div>
        )}
      </div>
    </div>
  );
}

/* =====================================================================
   8. RECENTLY VIEWED PRODUCTS (Category + Sorting Dropdowns)
   ===================================================================== */
export function RecentlyViewedSection({
  recentProducts,
  categories,
  onInspectProduct,
  onQuickAddToCart,
}) {
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('RECENT');

  const filtered = useMemo(() => {
    const list = (recentProducts || []).filter(
      (p) => categoryFilter === 'ALL' || String(p.categoryId) === String(categoryFilter)
    );
    if (sortBy === 'PRICE_ASC') list.sort((a, b) => Number(a.price) - Number(b.price));
    else if (sortBy === 'PRICE_DESC') list.sort((a, b) => Number(b.price) - Number(a.price));
    else if (sortBy === 'NAME_ASC') list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    return list;
  }, [recentProducts, categoryFilter, sortBy]);

  return (
    <div className="warm-card full-height">
      <div className="warm-card-header" style={{ flexWrap: 'wrap' }}>
        <div className="warm-card-title">
          <span>👀</span>
          <span>Recently Viewed Products ({filtered.length})</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <select className="warm-pill-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c.categoryId} value={c.categoryId}>
                {c.categoryName}
              </option>
            ))}
          </select>
          <select className="warm-pill-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="RECENT">Sort: Most Recent</option>
            <option value="PRICE_ASC">Price: Low to High</option>
            <option value="PRICE_DESC">Price: High to Low</option>
            <option value="NAME_ASC">Name: A to Z</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#8c6d52' }}>
          No recently viewed products match this filter.
        </div>
      ) : (
        <div className="admin-scroll-body">
          <div className="store-cards-grid">
            {filtered.map((p) => (
              <div key={p.id} className="store-shoe-card" style={{ cursor: 'default' }}>
                <div className="store-shoe-thumb" style={{ cursor: 'pointer' }} onClick={() => onInspectProduct(p.id)}>
                  <img src={p.firstImage || FALLBACK_IMG} alt={p.name} />
                  {p.categoryName && <span className="store-shoe-cat-tag">{p.categoryName}</span>}
                </div>
                <div className="store-shoe-body">
                  <div className="store-shoe-name" title={p.name}>{p.name}</div>
                  <div className="store-shoe-price">{formatINR(p.price)}</div>
                  <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.45rem' }}>
                    <button
                      type="button"
                      className="btn-warm-outline"
                      style={{ flex: 1, padding: '0.35rem 0.5rem', fontSize: '0.74rem' }}
                      onClick={() => onInspectProduct(p.id)}
                    >
                      View
                    </button>
                    <button
                      type="button"
                      className="btn-warm"
                      style={{ flex: 1, padding: '0.35rem 0.5rem', fontSize: '0.74rem' }}
                      disabled={p.stock <= 0}
                      onClick={() => onQuickAddToCart(p)}
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* =====================================================================
   9. RECOMMENDED PRODUCTS (Category + Price Range + Sorting Dropdowns)
   ===================================================================== */
export function RecommendedSection({
  products,
  categories,
  onInspectProduct,
  onQuickAddToCart,
}) {
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [priceRange, setPriceRange] = useState('ALL');
  const [sortBy, setSortBy] = useState('RECOMMENDED');

  const filtered = useMemo(() => {
    const list = (products || []).filter((p) => {
      const matchCat = categoryFilter === 'ALL' || String(p.categoryId) === String(categoryFilter);
      const price = Number(p.price) || 0;
      const matchPrice =
        priceRange === 'ALL' ||
        (priceRange === 'UNDER_7K' && price < 7000) ||
        (priceRange === '7K_14K' && price >= 7000 && price <= 14000) ||
        (priceRange === 'ABOVE_14K' && price > 14000);
      return matchCat && matchPrice;
    });

    if (sortBy === 'PRICE_ASC') list.sort((a, b) => Number(a.price) - Number(b.price));
    else if (sortBy === 'PRICE_DESC') list.sort((a, b) => Number(b.price) - Number(a.price));
    else if (sortBy === 'STOCK_DESC') list.sort((a, b) => (b.stock || 0) - (a.stock || 0));
    return list;
  }, [products, categoryFilter, priceRange, sortBy]);

  return (
    <div className="warm-card full-height">
      <div className="warm-card-header" style={{ flexWrap: 'wrap' }}>
        <div className="warm-card-title">
          <span>✨</span>
          <span>Recommended Products ({filtered.length})</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <select className="warm-pill-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c.categoryId} value={c.categoryId}>
                {c.categoryName}
              </option>
            ))}
          </select>
          <select className="warm-pill-select" value={priceRange} onChange={(e) => setPriceRange(e.target.value)}>
            <option value="ALL">All Prices</option>
            <option value="UNDER_7K">Under ₹7,000</option>
            <option value="7K_14K">₹7,000 – ₹14,000</option>
            <option value="ABOVE_14K">Above ₹14,000</option>
          </select>
          <select className="warm-pill-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="RECOMMENDED">Sort: Recommended</option>
            <option value="PRICE_ASC">Price: Low to High</option>
            <option value="PRICE_DESC">Price: High to Low</option>
            <option value="STOCK_DESC">Availability: High Stock</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#8c6d52' }}>
          No recommended footwear matches the selected category and price range.
        </div>
      ) : (
        <div className="admin-scroll-body">
          <div className="store-cards-grid">
            {filtered.map((p) => (
              <div key={p.id} className="store-shoe-card" style={{ cursor: 'default' }}>
                <div className="store-shoe-thumb" style={{ cursor: 'pointer' }} onClick={() => onInspectProduct(p.id)}>
                  <img src={p.firstImage || FALLBACK_IMG} alt={p.name} />
                  {p.categoryName && <span className="store-shoe-cat-tag">{p.categoryName}</span>}
                </div>
                <div className="store-shoe-body">
                  <div className="store-shoe-name" title={p.name}>{p.name}</div>
                  <div className="store-shoe-price">{formatINR(p.price)}</div>
                  <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.45rem' }}>
                    <button
                      type="button"
                      className="btn-warm-outline"
                      style={{ flex: 1, padding: '0.35rem 0.5rem', fontSize: '0.74rem' }}
                      onClick={() => onInspectProduct(p.id)}
                    >
                      Inspect
                    </button>
                    <button
                      type="button"
                      className="btn-warm"
                      style={{ flex: 1, padding: '0.35rem 0.5rem', fontSize: '0.74rem' }}
                      disabled={p.stock <= 0}
                      onClick={() => onQuickAddToCart(p)}
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* =====================================================================
   10. RESET PASSWORD SECTION
   ===================================================================== */
export function UserResetPasswordSection({ user }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!user) {
    return (
      <SignInRequiredCard
        title="Sign in to reset your password"
        message="Update your customer account password securely once signed in."
      />
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentPassword) {
      setError('Current password is required');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const res = await api.post('/api/auth/change-password', {
        currentPassword,
        newPassword,
      });
      setSuccess(res.data.message || 'Password updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="warm-card" style={{ maxWidth: '480px' }}>
      <div className="warm-card-header">
        <div className="warm-card-title">
          <span>🔑</span>
          <span>Reset Password</span>
        </div>
      </div>
      {error && <div className="alert-box alert-danger">{error}</div>}
      {success && <div className="alert-box alert-success">{success}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Current Password</label>
          <input
            type="password"
            placeholder="Enter current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            disabled={submitting}
            required
          />
        </div>
        <div className="form-group">
          <label className="form-label">New Password (6+ chars)</label>
          <input
            type="password"
            placeholder="Enter new password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            disabled={submitting}
            required
          />
        </div>
        <div className="form-group">
          <label className="form-label">Confirm New Password</label>
          <input
            type="password"
            placeholder="Re-enter new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={submitting}
            required
          />
        </div>
        <button type="submit" className="btn-warm" disabled={submitting}>
          {submitting ? 'Updating Password...' : 'Update Password'}
        </button>
      </form>
    </div>
  );
}
