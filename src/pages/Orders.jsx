import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get('/api/orders');
        setOrders(res.data);
      } catch (err) {
        console.error('Error fetching orders:', err);
        setError('Failed to load your orders.');
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  if (loading) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '6rem 0' }}>
        <div className="spinner" style={{ width: '40px', height: '40px' }}></div>
        <p style={{ marginTop: '1rem', color: '#64748b' }}>Loading your orders...</p>
      </div>
    );
  }

  const isEmpty = orders.length === 0;

  return (
    <div className="container" style={{ minHeight: '75vh', paddingBottom: '4rem' }}>
      <h1 style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: '2rem', letterSpacing: '-0.02em' }}>
        My Orders
      </h1>
      <p style={{ color: '#64748b', fontSize: '0.95rem', marginBottom: '1.5rem' }}>
        View all verified purchases and order tracking history
      </p>

      {error && <div className="alert-box alert-danger">{error}</div>}

      {isEmpty ? (
        <div className="empty-state">
          <div className="empty-state-icon">📦</div>
          <h2 className="empty-state-title">You have not placed any orders yet</h2>
          <p className="empty-state-desc">Explore our latest footwear catalog and find your perfect pair.</p>
          <Link to="/" className="btn-primary" style={{ width: 'auto', padding: '0.75rem 2rem' }}>
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => {
            const formattedTotal = new Intl.NumberFormat('en-IN', {
              style: 'currency',
              currency: 'INR',
            }).format(order.totalAmount);

            const formattedDate = order.createdAt
              ? new Date(order.createdAt).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : 'Recent';

            return (
              <div key={order.orderId} className="order-card">
                <div className="order-header">
                  <div>
                    <div className="order-id">Order #{order.orderId}</div>
                    <div className="order-date">Placed on {formattedDate}</div>
                    {order.razorpayPaymentId && (
                      <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>
                        Payment ID: <code>{order.razorpayPaymentId}</code>
                      </div>
                    )}
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <span className={`order-status-badge ${order.status?.toLowerCase()}`}>
                      {order.status}
                    </span>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: '0.4rem' }}>
                      {formattedTotal}
                    </div>
                  </div>
                </div>

                {/* Items in this Order */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {order.items?.map((item) => (
                    <div
                      key={item.itemId}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        padding: '0.6rem 0',
                        borderBottom: '1px solid #f1f5f9',
                      }}
                    >
                      <img
                        src={item.firstImage || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=100&auto=format&fit=crop&q=80'}
                        alt={item.productName}
                        style={{
                          width: '60px',
                          height: '60px',
                          borderRadius: '8px',
                          objectFit: 'cover',
                          background: '#f1f5f9',
                        }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{item.productName}</div>
                        <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                          Size: <strong>{item.size}</strong> &bull; Qty: <strong>{item.quantity}</strong>
                        </div>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                        ₹{item.totalPrice?.toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
