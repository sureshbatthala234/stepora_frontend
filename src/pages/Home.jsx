import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import '../styles/userStore.css';

const SIZES = ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'];
const ITEMS_PER_PAGE = 8;
const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80';

export default function Home() {
  const { user, refreshCartCount } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null); // null means All Footwear
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search, Sort, Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [currentPage, setCurrentPage] = useState(1);

  // Right Details Inspector state
  const [selectedId, setSelectedId] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [detailTab, setDetailTab] = useState('overview'); // 'overview' | 'sizing' | 'shipping'
  const [selectedSize, setSelectedSize] = useState('UK 8');
  const [adding, setAdding] = useState(false);
  const [addedMessage, setAddedMessage] = useState('');

  // Fetch categories and sync optional ?category= query param
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await api.get('/api/categories');
        const list = res.data || [];
        setCategories(list);

        const paramCat = searchParams.get('category');
        if (paramCat) {
          const match = list.find(
            (c) => c.categoryName?.toLowerCase() === paramCat.toLowerCase()
          );
          if (match) {
            setSelectedCategory(match.categoryId);
          }
        }
      } catch (err) {
        console.error('Error fetching categories:', err);
      }
    };
    fetchCategories();
  }, [searchParams]);

  // Fetch products
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = selectedCategory
        ? `/api/products?categoryId=${selectedCategory}&page=0&size=200`
        : `/api/products?page=0&size=200`;
      const res = await api.get(url);
      setProducts(res.data.content || []);
    } catch (err) {
      console.error('Error fetching products:', err);
      setError('Failed to load products. Please ensure the backend is running.');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Filter & Sort
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? products.filter(
          (p) =>
            (p.name || '').toLowerCase().includes(q) ||
            (p.brand || '').toLowerCase().includes(q) ||
            (p.categoryName || '').toLowerCase().includes(q)
        )
      : [...products];

    if (sortBy === 'price-asc') {
      list.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortBy === 'name-asc') {
      list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }

    return list;
  }, [products, searchQuery, sortBy]);

  // Reset to page 1 when filters/search/sort change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * ITEMS_PER_PAGE;
  const pageProducts = filteredProducts.slice(startIdx, startIdx + ITEMS_PER_PAGE);

  // Keep a valid product selected in the right details panel
  useEffect(() => {
    if (filteredProducts.length === 0) {
      setSelectedId(null);
      return;
    }
    const stillVisible = filteredProducts.some((p) => p.id === selectedId);
    if (!stillVisible) {
      setSelectedId(filteredProducts[0].id);
    }
  }, [filteredProducts, selectedId]);

  const selectedProduct = useMemo(
    () => filteredProducts.find((p) => p.id === selectedId) || null,
    [filteredProducts, selectedId]
  );

  // Fetch full gallery/details when selected product changes
  useEffect(() => {
    if (!selectedId) {
      setDetailData(null);
      return;
    }
    let cancelled = false;
    setActiveImageIdx(0);
    setAddedMessage('');

    const loadDetails = async () => {
      try {
        const res = await api.get(`/api/products/${selectedId}`);
        if (!cancelled) {
          setDetailData(res.data);
        }
      } catch (err) {
        if (!cancelled) {
          setDetailData(null);
        }
      }
    };
    loadDetails();

    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const handleSelectProduct = (product) => {
    setSelectedId(product.id);
  };

  const handleAddToCart = async () => {
    if (!selectedProduct) return;
    if (!user) {
      navigate('/login');
      return;
    }

    setAdding(true);
    setAddedMessage('');
    try {
      await api.post('/api/cart/add', {
        productId: selectedProduct.id,
        size: selectedSize,
        quantity: 1,
      });
      await refreshCartCount();
      setAddedMessage('Added to cart!');
      setTimeout(() => setAddedMessage(''), 2500);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add item to cart');
    } finally {
      setAdding(false);
    }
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

  return (
    <div className="store-shell" style={{ minHeight: '82vh' }}>
      <div className="store-workspace">
        {/* LEFT PANEL: Product Catalog Grid (Image 1 layout + Image 2 colors) */}
        <section className="store-panel">
          <div className="store-panel-header">
            <div className="store-title-group">
              <h1 className="store-title">Products</h1>
              <span className="store-count-label">
                ({filteredProducts.length} items)
              </span>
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
                    style={{
                      background: 'transparent',
                      color: '#8c6d52',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      padding: '0 2px',
                    }}
                    title="Clear search"
                  >
                    ✕
                  </button>
                )}
              </div>

              {user && (
                <Link to="/cart" className="store-pill-btn">
                  <span>🛒</span>
                  <span>View Cart</span>
                </Link>
              )}
            </div>
          </div>

          {/* Category Filter Pills + Sort */}
          <div className="store-filter-row">
            <div className="store-cat-pills">
              <button
                type="button"
                className={`store-cat-pill ${selectedCategory === null ? 'active' : ''}`}
                onClick={() => setSelectedCategory(null)}
              >
                All Footwear
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.categoryId}
                  type="button"
                  className={`store-cat-pill ${
                    selectedCategory === cat.categoryId ? 'active' : ''
                  }`}
                  onClick={() =>
                    setSelectedCategory((prev) =>
                      prev === cat.categoryId ? null : cat.categoryId
                    )
                  }
                >
                  {cat.categoryName}
                </button>
              ))}
            </div>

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

          {/* Grid States */}
          {loading ? (
            <div style={{ textAlign: 'center', padding: '5rem 0' }}>
              <div className="spinner" style={{ width: '40px', height: '40px' }} />
              <p style={{ marginTop: '0.85rem', color: '#8c6d52', fontWeight: 600 }}>
                Loading footwear catalog...
              </p>
            </div>
          ) : error ? (
            <div className="alert-box alert-danger" style={{ margin: '1.5rem 0' }}>
              {error}
            </div>
          ) : pageProducts.length === 0 ? (
            <div className="empty-state" style={{ margin: '1rem 0' }}>
              <div className="empty-state-icon">👟</div>
              <h3 className="empty-state-title">No footwear found</h3>
              <p className="empty-state-desc">
                Try clearing your search or selecting a different category.
              </p>
              <button
                type="button"
                className="detail-btn-primary"
                style={{ margin: '0 auto', padding: '0.6rem 1.4rem' }}
                onClick={() => {
                  setSelectedCategory(null);
                  setSearchQuery('');
                }}
              >
                Browse All Footwear
              </button>
            </div>
          ) : (
            <>
              <div className="store-cards-grid">
                {pageProducts.map((product) => {
                  const isSelected = selectedProduct?.id === product.id;
                  const stockClass =
                    product.stock <= 0 ? 'out' : product.stock <= 5 ? 'low' : '';
                  const stockLabel =
                    product.stock <= 0
                      ? 'Out of stock'
                      : `${product.stock} in stock`;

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
                          <span className="store-shoe-cat-tag">
                            {product.categoryName}
                          </span>
                        )}
                      </div>

                      <div className="store-shoe-body">
                        <div className="store-shoe-name" title={product.name}>
                          {product.name}
                        </div>
                        <div className="store-shoe-price">
                          {formatINR(product.price)}
                        </div>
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

              {/* Pagination Footer */}
              <div className="store-pagination">
                <span>
                  Showing {startIdx + 1}–
                  {Math.min(startIdx + pageProducts.length, filteredProducts.length)} of{' '}
                  {filteredProducts.length} products
                </span>

                {totalPages > 1 && (
                  <div className="store-page-btns">
                    <button
                      type="button"
                      className="store-page-btn"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    >
                      ‹
                    </button>
                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                      (pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          className={`store-page-btn ${
                            safePage === pageNum ? 'active' : ''
                          }`}
                          onClick={() => setCurrentPage(pageNum)}
                        >
                          {pageNum}
                        </button>
                      )
                    )}
                    <button
                      type="button"
                      className="store-page-btn"
                      disabled={safePage >= totalPages}
                      onClick={() =>
                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                      }
                    >
                      ›
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </section>

        {/* RIGHT PANEL: Product Details Inspector */}
        <aside className="store-panel detail-panel">
          <div className="detail-header">
            <h2 className="detail-heading">Product Details</h2>
            <Link to={user ? '/orders' : '/login'} className="detail-view-link">
              {user ? 'My Orders →' : 'Sign In →'}
            </Link>
          </div>

          {!selectedProduct ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#8c6d52' }}>
              <div style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>👟</div>
              <p style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                Select any footwear card to inspect details, pick a UK size, and add to cart.
              </p>
            </div>
          ) : (
            <>
              {/* Inspector Sub-Tabs */}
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
                  Sizes & Stock
                </button>
                <button
                  type="button"
                  className={`detail-tab ${detailTab === 'shipping' ? 'active' : ''}`}
                  onClick={() => setDetailTab('shipping')}
                >
                  Delivery
                </button>
              </div>

              {/* Preview Image + Thumbnails */}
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
                        className={`detail-thumb-btn ${
                          activeImageIdx === idx ? 'active' : ''
                        }`}
                        onClick={() => setActiveImageIdx(idx)}
                      >
                        <img src={imgUrl} alt={`${selectedProduct.name} view ${idx + 1}`} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Tab Content */}
              {detailTab === 'overview' && (
                <div className="detail-info-box">
                  <div className="detail-meta-top">
                    <span className="detail-brand-pill">
                      {selectedProduct.brand}
                    </span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#8c6d52' }}>
                      {selectedProduct.categoryName}
                    </span>
                  </div>

                  <div className="detail-product-name">
                    {selectedProduct.name}
                  </div>

                  <div className="detail-price-row">
                    <span className="detail-price">
                      {formatINR(selectedProduct.price)}
                    </span>
                    <span
                      className={`store-stock-text ${
                        selectedProduct.stock <= 0
                          ? 'out'
                          : selectedProduct.stock <= 5
                            ? 'low'
                            : ''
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
                  <div className="detail-product-name">
                    {selectedProduct.name}
                  </div>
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
                  <div className="detail-product-name">Shipping & Authenticity</div>
                  <p className="detail-desc">
                    • 100% authentic {selectedProduct.brand} footwear.<br />
                    • Free express dispatch within 24 hours.<br />
                    • 7-day easy size exchange & verified Razorpay checkout.
                  </p>
                </div>
              )}

              {/* UK Size Picker */}
              <div>
                <div className="detail-section-label">
                  Select UK Size ({selectedSize}):
                </div>
                <div className="detail-size-grid">
                  {SIZES.map((size) => (
                    <button
                      key={size}
                      type="button"
                      className={`detail-size-pill ${
                        selectedSize === size ? 'selected' : ''
                      }`}
                      onClick={() => setSelectedSize(size)}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              {/* Bottom Action Buttons */}
              <div className="detail-actions">
                <button
                  type="button"
                  className="detail-btn-outline"
                  onClick={() => navigate(user ? '/cart' : '/login')}
                >
                  {user ? 'Go to Cart' : 'Sign In'}
                </button>
                <button
                  type="button"
                  className="detail-btn-primary"
                  disabled={adding || selectedProduct.stock <= 0}
                  onClick={handleAddToCart}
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
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
