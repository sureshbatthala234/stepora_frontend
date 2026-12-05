import React from 'react';
import { MonthlyRevenueChart, SalesByRegionChart } from './OverviewCharts';

export default function AdminOverviewPage({
  report,
  reportRange,
  onRangeChange,
  products,
  categories = [],
  currentOrders,
  completedOrders,
  onNavigate,
}) {
  const totalSales = report?.totalRevenue ?? 0;
  const activeUsers = report?.activeUsersCount ?? 0;
  const newOrders = currentOrders.length + completedOrders.length;

  const recentActivities = [
    ...completedOrders.slice(0, 2).map((o) => ({
      icon: '✅',
      title: `Order #${o.orderId} completed (₹${Number(o.totalAmount).toLocaleString('en-IN')})`,
      time: o.customerUsername ? `Customer: ${o.customerUsername}` : 'Verified payment',
    })),
    ...currentOrders.slice(0, 2).map((o) => ({
      icon: '⏳',
      title: `Order #${o.orderId} is ${o.status}`,
      time: o.customerUsername ? `Customer: ${o.customerUsername}` : 'Awaiting completion',
    })),
  ];

  if (recentActivities.length === 0) {
    recentActivities.push({
      icon: '👟',
      title: `${products.length} active footwear items in catalog`,
      time: 'Store ready',
    });
  }

  return (
    <div className="overview-grid-shell">
      {/* Top 3-Column Visual Grid */}
      <div className="overview-top-grid">
        <MonthlyRevenueChart
          totalRevenue={totalSales}
          range={reportRange}
          onRangeChange={onRangeChange}
        />

        {/* Summary Cards Stack */}
        <div className="summary-stack">
          <div className="kpi-card highlight">
            <div>
              <div className="kpi-label">🛒 Total Sales</div>
              <div className="kpi-value">
                ₹{Number(totalSales).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="kpi-trend">{report?.period || 'Overall Business'}</div>
            </div>
            <div className="kpi-watermark">📶</div>
          </div>

          <div className="kpi-card">
            <div>
              <div className="kpi-label">👥 Active Users</div>
              <div className="kpi-value">{activeUsers}</div>
              <div className="kpi-trend">Registered accounts in MySQL</div>
            </div>
            <div className="kpi-watermark">👥</div>
          </div>

          <div className="kpi-card">
            <div>
              <div className="kpi-label">📦 Total Orders</div>
              <div className="kpi-value">{newOrders}</div>
              <div className="kpi-trend">{currentOrders.length} pending &bull; {completedOrders.length} completed</div>
            </div>
            <div className="kpi-watermark">🛍️</div>
          </div>
        </div>

        <SalesByRegionChart
          revenueByCategory={report?.revenueByCategory}
          categories={categories}
          range={reportRange}
          onRangeChange={onRangeChange}
        />
      </div>

      {/* Bottom 2-Column Grid: Data Table + Recent Activity Widget */}
      <div className="overview-bottom-grid">
        <div className="warm-card">
          <div className="warm-card-header">
            <div className="warm-card-title">
              <span>🗄️</span>
              <span>Data Table</span>
            </div>
            <button
              type="button"
              className="btn-warm-outline"
              onClick={() => onNavigate('product')}
            >
              View All →
            </button>
          </div>

          <div className="warm-table-wrap">
            <table className="warm-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Price</th>
                  <th>Category</th>
                  <th>Stock</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {products.slice(0, 4).map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.name}</strong></td>
                    <td>₹{Number(p.price).toLocaleString('en-IN')}</td>
                    <td>{p.categoryName}</td>
                    <td>{p.stock}</td>
                    <td>
                      <span className={`status-dot ${p.stock > 5 ? 'online' : p.stock > 0 ? 'pending' : 'inactive'}`}>
                        {p.stock > 5 ? 'In Stock' : p.stock > 0 ? 'Low Stock' : 'Out of Stock'}
                      </span>
                    </td>
                  </tr>
                ))}
                {products.length === 0 && (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', color: '#8c6d52' }}>
                      No active products found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="warm-card">
          <div className="warm-card-header">
            <div className="warm-card-title">
              <span>📋</span>
              <span>Recent Activity</span>
            </div>
            <button
              type="button"
              className="btn-warm-outline"
              onClick={() => onNavigate('completed-order')}
            >
              Orders
            </button>
          </div>

          <div className="activity-list">
            {recentActivities.map((act, i) => (
              <div key={i} className="activity-item">
                <div className="activity-left">
                  <div className="activity-icon">{act.icon}</div>
                  <div>
                    <div className="activity-title">{act.title}</div>
                    <div className="activity-time">{act.time}</div>
                  </div>
                </div>
                <span style={{ color: '#8c6d52', fontWeight: 700 }}>⋮</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
