import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import CartItemRow from '../components/CartItemRow';

export default function Cart() {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [error, setError] = useState(null);
  const [paymentSuccess, setPaymentSuccess] = useState(null);

  const { user, refreshCartCount } = useAuth();
  const navigate = useNavigate();

  const fetchCart = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/api/cart');
      setCart(res.data);
    } catch (err) {
      console.error('Error fetching cart:', err);
      setError('Failed to load shopping cart');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const handleUpdateQuantity = async (cartItemId, newQty) => {
    try {
      const res = await api.put('/api/cart/update', {
        cartItemId,
        quantity: newQty,
      });
      setCart(res.data);
      await refreshCartCount();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update quantity');
    }
  };

  const handleRemoveItem = async (cartItemId) => {
    try {
      const res = await api.delete(`/api/cart/remove?cartItemId=${cartItemId}`);
      setCart(res.data);
      await refreshCartCount();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove item');
    }
  };

  const handleProceedToCheckout = async () => {
    if (!cart || !cart.items || cart.items.length === 0) {
      alert('Cart is empty');
      return;
    }

    setCheckoutLoading(true);
    setError(null);

    try {
      // 1. Call /api/payment/create
      const createRes = await api.post('/api/payment/create');
      const { orderId, razorpayOrderId, amountInPaise, keyId } = createRes.data;

      // Check if Razorpay script is loaded
      if (typeof window.Razorpay === 'undefined') {
        throw new Error('Razorpay SDK failed to load. Please check your internet connection.');
      }

      // 2. Open Razorpay Checkout modal
      const options = {
        key: keyId,
        amount: amountInPaise,
        currency: 'INR',
        name: 'Stepora',
        description: `Order ${orderId}`,
        image: 'https://cdn-icons-png.flaticon.com/512/2589/2589903.png',
        order_id: razorpayOrderId,
        handler: async function (response) {
          // 3. On success handler, call /api/payment/verify
          try {
            const verifyRes = await api.post('/api/payment/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });

            await refreshCartCount();
            setPaymentSuccess(verifyRes.data.message || 'Payment successful!');
            setTimeout(() => {
              navigate('/orders');
            }, 2000);
          } catch (verifyErr) {
            alert(verifyErr.response?.data?.message || 'Payment verification failed');
          }
        },
        prefill: {
          name: user || 'Shoe Customer',
          email: `${user || 'customer'}@example.com`,
          contact: '9999999999',
        },
        theme: {
          color: '#8b5624',
        },
        modal: {
          ondismiss: function () {
            setCheckoutLoading(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (response) {
        alert(`Payment Failed: ${response.error.description}`);
        setCheckoutLoading(false);
      });
      rzp.open();
    } catch (err) {
      console.error('Checkout error:', err);
      setError(err.response?.data?.message || err.message || 'Failed to initiate checkout');
      setCheckoutLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '6rem 0' }}>
        <div className="spinner" style={{ width: '40px', height: '40px' }}></div>
        <p style={{ marginTop: '1rem', color: '#64748b' }}>Loading your cart...</p>
      </div>
    );
  }

  const items = cart?.items || [];
  const isEmpty = items.length === 0;

  return (
    <div className="container" style={{ minHeight: '75vh' }}>
      <h1 style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: '2rem', letterSpacing: '-0.02em' }}>
        Shopping Cart ({cart?.totalProducts || 0} items)
      </h1>

      {error && <div className="alert-box alert-danger" style={{ marginTop: '1rem' }}>{error}</div>}
      {paymentSuccess && (
        <div className="alert-box alert-success" style={{ marginTop: '1rem' }}>
          🎉 {paymentSuccess} Redirecting to your Orders...
        </div>
      )}

      {isEmpty ? (
        <div className="empty-state">
          <div className="empty-state-icon">🛒</div>
          <h2 className="empty-state-title">Your cart is empty</h2>
          <p className="empty-state-desc">Looks like you haven't added any pairs to your cart yet.</p>
          <Link to="/" className="btn-primary" style={{ width: 'auto', padding: '0.75rem 2rem' }}>
            Browse Footwear Collection
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          {/* Cart Item Rows */}
          <div className="cart-items-card">
            {items.map((item) => (
              <CartItemRow
                key={item.cartItemId}
                item={item}
                onUpdateQuantity={handleUpdateQuantity}
                onRemove={handleRemoveItem}
              />
            ))}
          </div>

          {/* Order Summary */}
          <div className="order-summary-card">
            <h3 className="summary-title">Order Summary</h3>

            <div className="summary-row">
              <span>Subtotal</span>
              <span>₹{cart.subtotal?.toFixed(2)}</span>
            </div>

            <div className="summary-row">
              <span>Estimated Shipping</span>
              <span>{cart.shipping > 0 ? `₹${cart.shipping?.toFixed(2)}` : 'FREE'}</span>
            </div>

            <div className="summary-row">
              <span>Total Shoes</span>
              <span>{cart.totalProducts} pairs</span>
            </div>

            <div className="summary-row total">
              <span>Total Amount</span>
              <span>₹{cart.total?.toFixed(2)}</span>
            </div>

            <button
              className="btn-checkout"
              disabled={checkoutLoading || isEmpty}
              onClick={handleProceedToCheckout}
            >
              {checkoutLoading ? (
                <>
                  <span className="spinner" style={{ width: '20px', height: '20px' }}></span>
                  <span>Opening Razorpay...</span>
                </>
              ) : (
                <>
                  <span>🔒</span>
                  <span>Proceed to Checkout</span>
                </>
              )}
            </button>

            <div style={{ textAlign: 'center', marginTop: '1rem', fontSize: '0.8rem', color: '#64748b' }}>
              Test Mode Payment • Powered by Razorpay
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
