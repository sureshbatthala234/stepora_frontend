import React, { useState } from 'react';
import api from '../../api/axios';
import Modal from '../Modal';

/* =====================================================================
   2. PRODUCT SECTION (With Inline Add Product Form)
   ===================================================================== */
export function ProductSection({ products, categories, onProductAdded }) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [availabilityFilter, setAvailabilityFilter] = useState('ALL');

  const [showAddForm, setShowAddForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [newProduct, setNewProduct] = useState({
    name: '',
    brand: '',
    imageUrl: '',
    price: '',
    categoryId: categories[0]?.categoryId || '',
    description: '',
    stock: '',
  });

  const handleOpenAdd = () => {
    setFormError('');
    setFormSuccess('');
    setNewProduct({
      name: '',
      brand: '',
      imageUrl: '',
      price: '',
      categoryId: categories[0]?.categoryId || '',
      description: '',
      stock: '',
    });
    setShowAddForm(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!newProduct.name.trim()) {
      setFormError('Product name is required.');
      return;
    }
    if (!newProduct.brand.trim()) {
      setFormError('Brand is required.');
      return;
    }
    if (!newProduct.price || Number(newProduct.price) <= 0) {
      setFormError('Price must be greater than 0.');
      return;
    }
    if (newProduct.stock === '' || Number(newProduct.stock) < 0) {
      setFormError('Stock quantity must be 0 or greater.');
      return;
    }
    if (!newProduct.categoryId) {
      setFormError('Please select a category.');
      return;
    }

    setSaving(true);
    setFormError('');
    setFormSuccess('');
    try {
      const urls = newProduct.imageUrl
        .split('\n')
        .map((u) => u.trim())
        .filter((u) => u.length > 0);

      await api.post('/admin/products/add', {
        name: newProduct.name.trim(),
        brand: newProduct.brand.trim(),
        description: newProduct.description.trim(),
        price: parseFloat(newProduct.price),
        stock: parseInt(newProduct.stock, 10),
        categoryId: parseInt(newProduct.categoryId, 10),
        imageUrls: urls,
      });

      setFormSuccess(`Product "${newProduct.name.trim()}" added successfully!`);
      setShowAddForm(false);
      if (onProductAdded) {
        await onProductAdded();
      }
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to add product.');
    } finally {
      setSaving(false);
    }
  };

  const filtered = products.filter((p) => {
    const matchesSearch =
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.brand.toLowerCase().includes(search.toLowerCase()) ||
      String(p.id).includes(search.trim());
    const matchesCategory =
      categoryFilter === 'ALL' || String(p.categoryId) === String(categoryFilter);
    const matchesAvailability =
      availabilityFilter === 'ALL' ||
      (availabilityFilter === 'IN_STOCK' && p.stock > 5) ||
      (availabilityFilter === 'LOW_STOCK' && p.stock > 0 && p.stock <= 5) ||
      (availabilityFilter === 'OUT_OF_STOCK' && p.stock <= 0);

    return matchesSearch && matchesCategory && matchesAvailability;
  });

  return (
    <div className="warm-card full-height">
      <div className="warm-card-header" style={{ flexWrap: 'wrap' }}>
        <div className="warm-card-title">
          <span>👟</span>
          <span>{showAddForm ? 'Add New Product' : `All Products (${filtered.length})`}</span>
        </div>
        {!showAddForm && (
          <button type="button" className="btn-warm" onClick={handleOpenAdd}>
            + Add Product
          </button>
        )}
      </div>

      {formSuccess && <div className="alert-box alert-success">{formSuccess}</div>}

      {showAddForm ? (
        <div className="admin-scroll-body">
          {formError && <div className="alert-box alert-danger">{formError}</div>}
          <form onSubmit={handleSaveProduct} style={{ maxWidth: '720px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
              <div className="form-group">
                <label className="form-label">Product Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Nike Air Max Plus"
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                  disabled={saving}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Brand *</label>
                <input
                  type="text"
                  placeholder="e.g. Nike, Adidas, Puma"
                  value={newProduct.brand}
                  onChange={(e) => setNewProduct({ ...newProduct, brand: e.target.value })}
                  disabled={saving}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.85rem' }}>
              <div className="form-group">
                <label className="form-label">Price (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="7999.00"
                  value={newProduct.price}
                  onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                  disabled={saving}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  value={newProduct.categoryId}
                  onChange={(e) => setNewProduct({ ...newProduct, categoryId: e.target.value })}
                  disabled={saving}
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
                <label className="form-label">Stock Quantity *</label>
                <input
                  type="number"
                  min="0"
                  placeholder="25"
                  value={newProduct.stock}
                  onChange={(e) => setNewProduct({ ...newProduct, stock: e.target.value })}
                  disabled={saving}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Product Image URL</label>
              <input
                type="url"
                placeholder="https://images.unsplash.com/photo-..."
                value={newProduct.imageUrl}
                onChange={(e) => setNewProduct({ ...newProduct, imageUrl: e.target.value })}
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                rows="3"
                placeholder="Detailed description of features and materials"
                value={newProduct.description}
                onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                disabled={saving}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="submit" className="btn-warm" disabled={saving}>
                {saving ? 'Saving Product...' : 'Save Product'}
              </button>
              <button
                type="button"
                className="btn-warm-outline"
                onClick={() => {
                  setShowAddForm(false);
                  setFormError('');
                }}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      ) : (
        <>
          {/* Block-level Search & Dropdown Filters */}
          <div style={{ flexShrink: 0, display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
            <input
              type="text"
              placeholder="Search by product name, brand, or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ flex: '1 1 220px' }}
            />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              style={{ width: 'auto', minWidth: '170px' }}
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c.categoryId} value={c.categoryId}>
                  {c.categoryName}
                </option>
              ))}
            </select>
            <select
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              style={{ width: 'auto', minWidth: '170px' }}
            >
              <option value="ALL">All Availability</option>
              <option value="IN_STOCK">In Stock (&gt; 5)</option>
              <option value="LOW_STOCK">Low Stock (1–5)</option>
              <option value="OUT_OF_STOCK">Out of Stock (0)</option>
            </select>
          </div>

          <div className="warm-table-wrap">
            <table className="warm-table">
              <thead>
                <tr>
                  <th>Image</th>
                  <th>ID</th>
                  <th>Product Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Availability</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <img
                        src={p.firstImage || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=100'}
                        alt={p.name}
                        style={{ width: 46, height: 46, borderRadius: 10, objectFit: 'cover', background: '#f5e8d5' }}
                      />
                    </td>
                    <td>#{p.id}</td>
                    <td>
                      <strong>{p.name}</strong>
                      <div style={{ fontSize: '0.76rem', color: '#8c6d52' }}>{p.brand}</div>
                    </td>
                    <td>{p.categoryName}</td>
                    <td>₹{Number(p.price).toLocaleString('en-IN')}</td>
                    <td>
                      <span className={`status-dot ${p.stock > 5 ? 'online' : p.stock > 0 ? 'pending' : 'inactive'}`}>
                        {p.stock > 5 ? `In Stock (${p.stock})` : p.stock > 0 ? `Low Stock (${p.stock})` : 'Out of Stock'}
                      </span>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', color: '#8c6d52', padding: '1.5rem' }}>
                      No products match the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

/* =====================================================================
   3. UPDATE PRODUCT SECTION
   ===================================================================== */
export function UpdateProductSection({ products, categories, onProductUpdated }) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [form, setForm] = useState({
    productId: '',
    name: '',
    brand: '',
    description: '',
    price: '',
    stock: '',
    categoryId: '',
    imageUrls: '',
  });
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const matchingProducts = products.filter(
    (p) =>
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      String(p.id).includes(search.trim())
  );

  const handleSelectProduct = async (id) => {
    setSelectedId(id);
    setError('');
    setSuccess('');
    if (!id) return;

    setLoadingDetails(true);
    try {
      const res = await api.get(`/api/products/${id}`);
      const d = res.data;
      setForm({
        productId: d.id,
        name: d.name || '',
        brand: d.brand || '',
        description: d.description || '',
        price: d.price ?? '',
        stock: d.stock ?? '',
        categoryId: d.categoryId || (categories[0]?.categoryId ?? ''),
        imageUrls: (d.images || []).join('\n'),
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load product details');
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.productId) {
      setError('Please select a product to update');
      return;
    }
    if (Number(form.price) <= 0) {
      setError('Price must be greater than 0');
      return;
    }
    if (Number(form.stock) < 0) {
      setError('Stock cannot be negative');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const urls = form.imageUrls
        .split('\n')
        .map((u) => u.trim())
        .filter((u) => u.length > 0);

      const res = await api.put('/admin/products/update', {
        productId: Number(form.productId),
        name: form.name,
        brand: form.brand,
        description: form.description,
        price: parseFloat(form.price),
        stock: parseInt(form.stock, 10),
        categoryId: parseInt(form.categoryId, 10),
        imageUrls: urls,
      });
      setSuccess(`Updated "${res.data.name}" successfully!`);
      await onProductUpdated();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update product');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-page-grid full-height" style={{ gridTemplateColumns: '1fr 1.4fr' }}>
      <div className="warm-card full-height">
        <div className="warm-card-header">
          <div className="warm-card-title">
            <span>🔍</span>
            <span>Select Product to Edit</span>
          </div>
        </div>
        <input
          type="text"
          placeholder="Search product by name or ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ marginBottom: '0.85rem', flexShrink: 0 }}
        />

        <div className="admin-scroll-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {matchingProducts.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelectProduct(p.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.6rem 0.75rem',
                borderRadius: 12,
                textAlign: 'left',
                border: String(selectedId) === String(p.id) ? '1.5px solid #8b5624' : '1px solid #eadcc9',
                background: String(selectedId) === String(p.id) ? '#f5e8d5' : '#fffdf9',
              }}
            >
              <img
                src={p.firstImage || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=100'}
                alt={p.name}
                style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover' }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#362210' }}>{p.name}</div>
                <div style={{ fontSize: '0.76rem', color: '#8c6d52' }}>
                  #{p.id} &bull; ₹{Number(p.price).toLocaleString('en-IN')} &bull; Stock: {p.stock}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="warm-card full-height">
        <div className="warm-card-header">
          <div className="warm-card-title">
            <span>✏️</span>
            <span>Edit Product Details</span>
          </div>
        </div>

        <div className="admin-scroll-body">
          {error && <div className="alert-box alert-danger">{error}</div>}
          {success && <div className="alert-box alert-success">{success}</div>}

        {loadingDetails ? (
          <p style={{ color: '#8c6d52' }}>Loading product details...</p>
        ) : !form.productId ? (
          <p style={{ color: '#8c6d52', padding: '2rem 0' }}>
            Select an existing product from the left list to edit its name, image, price, description, category, or stock.
          </p>
        ) : (
          <form onSubmit={handleSave}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
              <div className="form-group">
                <label className="form-label">Product Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Brand</label>
                <input
                  type="text"
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.85rem' }}>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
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
                <label className="form-label">Price (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Stock</label>
                <input
                  type="number"
                  min="0"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                rows="3"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Image URLs (one per line)</label>
              <textarea
                rows="3"
                value={form.imageUrls}
                onChange={(e) => setForm({ ...form, imageUrls: e.target.value })}
              />
            </div>

            <button type="submit" className="btn-warm" disabled={saving}>
              {saving ? 'Saving Changes...' : 'Save Changes'}
            </button>
          </form>
        )}
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
   4. REMOVE PRODUCT SECTION (With Confirmation Modal)
   ===================================================================== */
export function RemoveProductSection({ products, onProductRemoved }) {
  const [search, setSearch] = useState('');
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const filtered = products.filter(
    (p) =>
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      String(p.id).includes(search.trim())
  );

  const handleConfirmDelete = async () => {
    if (!confirmTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/products/delete?productId=${confirmTarget.id}`);
      setFeedback(`Removed "${confirmTarget.name}" (#${confirmTarget.id}) from active catalog.`);
      setConfirmTarget(null);
      await onProductRemoved();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove product');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="warm-card full-height">
      <div className="warm-card-header" style={{ flexWrap: 'wrap' }}>
        <div className="warm-card-title">
          <span>🗑️</span>
          <span>Remove Product ({filtered.length})</span>
        </div>
        <input
          type="text"
          placeholder="Search product..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: '240px' }}
        />
      </div>

      {feedback && <div className="alert-box alert-success">{feedback}</div>}

      <div className="warm-table-wrap">
        <table className="warm-table">
          <thead>
            <tr>
              <th>Image</th>
              <th>ID</th>
              <th>Product Name</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id}>
                <td>
                  <img
                    src={p.firstImage || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=100'}
                    alt={p.name}
                    style={{ width: 42, height: 42, borderRadius: 8, objectFit: 'cover' }}
                  />
                </td>
                <td>#{p.id}</td>
                <td><strong>{p.name}</strong></td>
                <td>{p.categoryName}</td>
                <td>₹{Number(p.price).toLocaleString('en-IN')}</td>
                <td>{p.stock}</td>
                <td>
                  <button
                    type="button"
                    className="btn-warm-danger"
                    onClick={() => setConfirmTarget(p)}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={!!confirmTarget}
        onClose={() => !deleting && setConfirmTarget(null)}
        title="Confirm Product Removal"
      >
        <p style={{ color: '#5f4631', marginBottom: '1.25rem', lineHeight: 1.5 }}>
          Are you sure you want to remove <strong>{confirmTarget?.name}</strong> (ID #{confirmTarget?.id})?
          It will be deactivated from the store catalog while keeping past order history intact.
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <button
            type="button"
            className="btn-warm-outline"
            onClick={() => setConfirmTarget(null)}
            disabled={deleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn-warm-danger"
            style={{ padding: '0.55rem 1.15rem', fontSize: '0.88rem' }}
            onClick={handleConfirmDelete}
            disabled={deleting}
          >
            {deleting ? 'Removing...' : 'Yes, Remove Product'}
          </button>
        </div>
      </Modal>
    </div>
  );
}

/* =====================================================================
   5. CURRENT ORDER SECTION
   ===================================================================== */
export function CurrentOrderSection({ orders, onStatusUpdated }) {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [updatingId, setUpdatingId] = useState(null);
  const [feedback, setFeedback] = useState('');

  const filtered = orders.filter(
    (o) => statusFilter === 'ALL' || o.status === statusFilter
  );

  const handleStatusChange = async (orderId, newStatus) => {
    setUpdatingId(orderId);
    setFeedback('');
    try {
      await api.put(`/admin/orders/${orderId}/status`, { status: newStatus });
      setFeedback(`Order #${orderId} updated to ${newStatus}.`);
      await onStatusUpdated();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update order status');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="warm-card full-height">
      <div className="warm-card-header" style={{ flexWrap: 'wrap' }}>
        <div className="warm-card-title">
          <span>⏳</span>
          <span>Current Orders ({filtered.length})</span>
        </div>
        <select
          className="warm-pill-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All Pending / Failed</option>
          <option value="PENDING">PENDING</option>
          <option value="FAILED">FAILED</option>
        </select>
      </div>

      {feedback && <div className="alert-box alert-success">{feedback}</div>}

      <div className="warm-table-wrap">
        <table className="warm-table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Products / Qty</th>
              <th>Amount</th>
              <th>Order Date</th>
              <th>Update Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => {
              const productSummary =
                o.items && o.items.length > 0
                  ? o.items.map((it) => `${it.productName} (${it.size} × ${it.quantity})`).join(', ')
                  : 'Awaiting payment verification';
              return (
                <tr key={o.orderId}>
                  <td><strong>#{o.orderId}</strong></td>
                  <td>
                    <div><strong>{o.customerUsername}</strong></div>
                    <div style={{ fontSize: '0.75rem', color: '#8c6d52' }}>{o.customerEmail}</div>
                  </td>
                  <td>
                    <div>{productSummary}</div>
                    {o.totalQuantity > 0 && (
                      <div style={{ fontSize: '0.75rem', color: '#8c6d52' }}>Qty: {o.totalQuantity}</div>
                    )}
                  </td>
                  <td>₹{Number(o.totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  <td>{o.createdAt ? new Date(o.createdAt).toLocaleString() : '—'}</td>
                  <td>
                    <select
                      className="warm-pill-select"
                      value={o.status}
                      disabled={updatingId === o.orderId}
                      onChange={(e) => handleStatusChange(o.orderId, e.target.value)}
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="SUCCESS">SUCCESS</option>
                      <option value="FAILED">FAILED</option>
                    </select>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', color: '#8c6d52', padding: '1.5rem' }}>
                  No pending or processing orders right now.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* =====================================================================
   6. COMPLETED ORDER SECTION
   ===================================================================== */
export function CompletedOrderSection({ orders }) {
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const filtered = orders.filter((o) => {
    const matchesSearch =
      !search.trim() ||
      o.orderId.toLowerCase().includes(search.toLowerCase()) ||
      (o.customerUsername || '').toLowerCase().includes(search.toLowerCase()) ||
      (o.customerEmail || '').toLowerCase().includes(search.toLowerCase());

    const orderDateStr = o.createdAt ? o.createdAt.split('T')[0] : '';
    const matchesDate = !dateFilter || orderDateStr === dateFilter;

    return matchesSearch && matchesDate;
  });

  return (
    <div className="warm-card full-height">
      <div className="warm-card-header" style={{ flexWrap: 'wrap' }}>
        <div className="warm-card-title">
          <span>✅</span>
          <span>Completed Orders ({filtered.length})</span>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Search order ID or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '210px' }}
          />
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            style={{ width: 'auto' }}
          />
          {dateFilter && (
            <button type="button" className="btn-warm-outline" onClick={() => setDateFilter('')}>
              Clear Date
            </button>
          )}
        </div>
      </div>

      <div className="warm-table-wrap">
        <table className="warm-table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Items</th>
              <th>Amount</th>
              <th>Completion Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => {
              const itemsText =
                o.items && o.items.length > 0
                  ? o.items.map((it) => `${it.productName} (${it.size} × ${it.quantity})`).join(', ')
                  : `${o.totalQuantity || 1} item(s)`;
              return (
                <tr key={o.orderId}>
                  <td><strong>#{o.orderId}</strong></td>
                  <td>
                    <div><strong>{o.customerUsername}</strong></div>
                    <div style={{ fontSize: '0.75rem', color: '#8c6d52' }}>{o.customerEmail}</div>
                  </td>
                  <td>{itemsText}</td>
                  <td>₹{Number(o.totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  <td>{(o.updatedAt || o.createdAt) ? new Date(o.updatedAt || o.createdAt).toLocaleString() : '—'}</td>
                  <td><span className="status-dot online">Completed</span></td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', color: '#8c6d52', padding: '1.5rem' }}>
                  No completed orders match your search/date filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* =====================================================================
   7. RESET PASSWORD SECTION
   ===================================================================== */
export function ResetPasswordSection() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
          <span>Reset Admin Password</span>
        </div>
      </div>

      {error && <div className="alert-box alert-danger">{error}</div>}
      {success && <div className="alert-box alert-success">{success}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="admin-cp-current">Current Password</label>
          <input
            id="admin-cp-current"
            type="password"
            placeholder="Enter current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            disabled={submitting}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="admin-cp-new">New Password (6+ chars)</label>
          <input
            id="admin-cp-new"
            type="password"
            placeholder="Enter new password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            disabled={submitting}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="admin-cp-confirm">Confirm New Password</label>
          <input
            id="admin-cp-confirm"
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
