import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const SIZES = ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'];

export default function ProductCard({ product }) {
  const [selectedSize, setSelectedSize] = useState('UK 8');
  const [adding, setAdding] = useState(false);
  const [addedMessage, setAddedMessage] = useState('');
  const { user, refreshCartCount } = useAuth();
  const navigate = useNavigate();

  const handleAddToCart = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    setAdding(true);
    setAddedMessage('');
    try {
      await api.post('/api/cart/add', {
        productId: product.id,
        size: selectedSize,
        quantity: 1,
      });
      await refreshCartCount();
      setAddedMessage('Added to cart!');
      setTimeout(() => setAddedMessage(''), 2500);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to add item to cart';
      alert(msg);
    } finally {
      setAdding(false);
    }
  };

  const formattedPrice = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(product.price);

  return (
    <div className="product-card">
      <div className="product-image-wrap">
        <img
          src={product.firstImage || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80'}
          alt={product.name}
          className="product-img"
          loading="lazy"
        />
        {product.categoryName && (
          <span className="product-badge-cat">{product.categoryName}</span>
        )}
      </div>

      <div className="product-details">
        <span className="product-brand">{product.brand}</span>
        <h3 className="product-title" title={product.name}>
          {product.name}
        </h3>
        <p className="product-desc">{product.description}</p>

        <div className="product-meta-row">
          <span className="product-price">{formattedPrice}</span>
          <span className={`product-stock ${product.stock <= 5 ? 'low' : ''}`}>
            {product.stock > 0 ? `${product.stock} in stock` : 'Out of Stock'}
          </span>
        </div>

        <div className="product-size-label">Select UK Size:</div>
        <div className="size-selector">
          {SIZES.map((size) => (
            <button
              key={size}
              type="button"
              className={`size-pill ${selectedSize === size ? 'selected' : ''}`}
              onClick={() => setSelectedSize(size)}
            >
              {size}
            </button>
          ))}
        </div>

        <button
          className="btn-add-cart"
          disabled={adding || product.stock <= 0}
          onClick={handleAddToCart}
        >
          {adding ? (
            <span className="spinner" style={{ width: '18px', height: '18px' }}></span>
          ) : addedMessage ? (
            <span>✓ {addedMessage}</span>
          ) : product.stock <= 0 ? (
            <span>Sold Out</span>
          ) : (
            <>
              <span>🛒</span>
              <span>Add to Cart ({selectedSize})</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
