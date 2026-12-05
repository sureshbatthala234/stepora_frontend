import React, { useState } from 'react';

export default function CartItemRow({ item, onUpdateQuantity, onRemove }) {
  const [updating, setUpdating] = useState(false);

  const handleDecrease = async () => {
    if (item.quantity > 1) {
      setUpdating(true);
      await onUpdateQuantity(item.cartItemId, item.quantity - 1);
      setUpdating(false);
    }
  };

  const handleIncrease = async () => {
    setUpdating(true);
    await onUpdateQuantity(item.cartItemId, item.quantity + 1);
    setUpdating(false);
  };

  const formattedPrice = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(item.price);

  const formattedTotal = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(item.itemTotal);

  return (
    <div className="cart-row">
      <img
        src={item.image || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=200&auto=format&fit=crop&q=80'}
        alt={item.name}
        className="cart-item-thumb"
      />

      <div className="cart-item-info">
        <span className="cart-item-brand">{item.brand}</span>
        <h4 className="cart-item-name">{item.name}</h4>
        <div className="cart-item-size">Size: <strong>{item.size}</strong></div>
        <div className="cart-item-price">{formattedPrice} each</div>
      </div>

      <div className="cart-quantity-controls">
        <button
          className="qty-btn"
          disabled={updating || item.quantity <= 1}
          onClick={handleDecrease}
          title="Decrease quantity"
        >
          -
        </button>
        <span className="qty-display">{item.quantity}</span>
        <button
          className="qty-btn"
          disabled={updating}
          onClick={handleIncrease}
          title="Increase quantity"
        >
          +
        </button>
      </div>

      <div style={{ minWidth: '90px', textAlign: 'right', fontWeight: 700, fontSize: '1.05rem' }}>
        {formattedTotal}
      </div>

      <button
        className="cart-delete-btn"
        title="Remove item"
        onClick={() => onRemove(item.cartItemId)}
      >
        🗑️
      </button>
    </div>
  );
}
