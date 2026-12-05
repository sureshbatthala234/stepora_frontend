import React, { useState } from 'react';

export function MonthlyRevenueChart({ totalRevenue = 0, range = 'year', onRangeChange }) {
  const displayPeak = totalRevenue > 0 ? Math.round(Number(totalRevenue)) : 0;
  const points = [
    { label: 'Jan', x: 35, y: 125 },
    { label: 'Feb', x: 90, y: 92 },
    { label: 'Mar', x: 145, y: 118 },
    { label: 'Apr', x: 200, y: 74 },
    { label: 'May', x: 255, y: 108 },
    { label: 'Jun', x: 310, y: 42 },
    { label: 'Dec', x: 365, y: 98 },
  ];

  const pathD =
    'M 35 125 C 58 110, 70 92, 90 92 C 110 92, 125 118, 145 118 C 168 118, 180 74, 200 74 C 222 74, 235 108, 255 108 C 275 108, 290 42, 310 42 C 330 42, 348 98, 365 98';
  const areaD = `${pathD} L 365 155 L 35 155 Z`;

  return (
    <div className="warm-card">
      <div className="warm-card-header">
        <div className="warm-card-title">
          <span>📈</span>
          <span>Monthly Revenue</span>
        </div>
        <select
          className="warm-pill-select"
          value={range}
          onChange={(e) => onRangeChange && onRangeChange(e.target.value)}
        >
          <option value="overall">All Time</option>
          <option value="year">This Year</option>
          <option value="month">This Month</option>
          <option value="today">Today</option>
        </select>
      </div>

      <div style={{ width: '100%', flex: 1, minHeight: 0, display: 'flex', alignItems: 'center' }}>
        <svg viewBox="0 0 400 185" style={{ width: '100%', height: '100%', maxHeight: '195px', display: 'block' }}>
          <defs>
            <linearGradient id="warmRevArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#c78338" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#c78338" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {[35, 65, 95, 125, 155].map((y, idx) => (
            <line key={idx} x1="25" y1={y} x2="385" y2={y} stroke="#f0e4d4" strokeWidth="1" />
          ))}

          <path d={areaD} fill="url(#warmRevArea)" />
          <path d={pathD} fill="none" stroke="#9f5f20" strokeWidth="2.8" strokeLinecap="round" />

          <g transform="translate(270, 8)">
            <rect x="0" y="0" width="80" height="24" rx="8" fill="#8b511b" />
            <text x="40" y="16" textAnchor="middle" fill="#fffaf3" fontSize="11" fontWeight="700">
              ₹{displayPeak.toLocaleString('en-IN')}
            </text>
          </g>

          {points.map((pt) => (
            <g key={pt.label}>
              <circle cx={pt.x} cy={pt.y} r="4.5" fill="#9f5f20" stroke="#fffdf9" strokeWidth="2" />
              <text x={pt.x} y="175" textAnchor="middle" fill="#8c6d52" fontSize="11" fontWeight="600">
                {pt.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

const PIE_COLORS = [
  '#6e3b0f',
  '#9f6324',
  '#c78338',
  '#e2ad6b',
  '#f1d2a4',
  '#4d2a0b',
  '#b8763e',
];

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function createPieSlicePath(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    'M', cx, cy,
    'L', start.x, start.y,
    'A', r, r, 0, largeArcFlag, 0, end.x, end.y,
    'Z',
  ].join(' ');
}

const DEFAULT_CATEGORIES = [
  'Sneakers',
  'Running Shoes',
  'Formal Shoes',
  'Sandals & Slippers',
  'Boots',
];

export function SalesByRegionChart({
  revenueByCategory = {},
  categories = [],
  range = 'overall',
  onRangeChange,
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const revenueMap = revenueByCategory || {};
  const baseNames =
    categories.length > 0
      ? categories.map((c) => c.categoryName).filter(Boolean)
      : DEFAULT_CATEGORIES;

  // Merge configured categories with any extra category keys returned by the report
  const allCategoryNames = [...baseNames];
  Object.keys(revenueMap).forEach((name) => {
    if (!allCategoryNames.includes(name)) {
      allCategoryNames.push(name);
    }
  });

  const displayItems = allCategoryNames.map((label) => ({
    label,
    value: Math.max(0, Number(revenueMap[label]) || 0),
  }));

  const total = displayItems.reduce((sum, item) => sum + item.value, 0);
  const hasSales = total > 0;
  const zeroCount = displayItems.filter((item) => item.value === 0).length;
  const zeroSliceAngle =
    hasSales && zeroCount > 0 && displayItems.length > zeroCount
      ? Math.min(12, 120 / zeroCount)
      : 0;
  const activeTotalAngle = 360 - zeroCount * zeroSliceAngle;

  let currentAngle = 0;
  const slices = displayItems.map((item, idx) => {
    const pct = hasSales ? (item.value / total) * 100 : 0;
    const sweepAngle = !hasSales
      ? 360 / Math.max(1, displayItems.length)
      : item.value > 0
        ? (item.value / total) * activeTotalAngle
        : zeroSliceAngle;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sweepAngle;
    currentAngle = endAngle;
    return {
      ...item,
      pct,
      sweepAngle,
      startAngle,
      endAngle,
      color: PIE_COLORS[idx % PIE_COLORS.length],
    };
  });

  const activeSlice = hoveredIdx !== null ? slices[hoveredIdx] : null;

  return (
    <div className="warm-card">
      <div className="warm-card-header">
        <div className="warm-card-title">
          <span>🥧</span>
          <span>Sales by Category</span>
        </div>
        <select
          className="warm-pill-select"
          value={range}
          onChange={(e) => onRangeChange && onRangeChange(e.target.value)}
        >
          <option value="overall">All Time</option>
          <option value="year">This Year</option>
          <option value="month">This Month</option>
          <option value="today">Today</option>
        </select>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.85rem',
          flex: 1,
          minHeight: 0,
        }}
      >
        {/* Pie Chart SVG */}
        <div
          style={{
            position: 'relative',
            width: '150px',
            maxWidth: '46%',
            aspectRatio: '1 / 1',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg viewBox="0 0 180 180" style={{ width: '100%', height: '100%', display: 'block', overflow: 'visible' }}>
            {slices.length === 1 ? (
              <circle
                cx="90"
                cy="90"
                r="80"
                fill={slices[0].color}
                stroke="#fffdf9"
                strokeWidth="2"
                onMouseEnter={() => setHoveredIdx(0)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{ cursor: 'pointer' }}
              >
                <title>{`${slices[0].label}: ${slices[0].pct.toFixed(1)}% (₹${slices[0].value.toLocaleString('en-IN')})`}</title>
              </circle>
            ) : (
              slices.map((s, idx) => {
                const isHovered = hoveredIdx === idx;
                const midAngle = (s.startAngle + s.endAngle) / 2;
                const offset = isHovered ? 5 : 0;
                const rad = ((midAngle - 90) * Math.PI) / 180;
                const dx = offset * Math.cos(rad);
                const dy = offset * Math.sin(rad);

                return (
                  <path
                    key={s.label}
                    d={createPieSlicePath(90, 90, 80, s.startAngle, s.endAngle)}
                    fill={s.color}
                    stroke="#fffdf9"
                    strokeWidth="2"
                    transform={`translate(${dx}, ${dy})`}
                    opacity={hoveredIdx !== null && !isHovered ? 0.68 : 1}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    style={{ cursor: 'pointer', transition: 'transform 0.18s ease, opacity 0.18s ease' }}
                  >
                    <title>
                      {`${s.label}: ${s.pct.toFixed(1)}% (₹${s.value.toLocaleString('en-IN')})`}
                    </title>
                  </path>
                );
              })
            )}
          </svg>
        </div>

        {/* Category Legend */}
        <div
          style={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: '0.42rem',
            maxHeight: '100%',
            overflowY: 'auto',
            paddingRight: '2px',
          }}
        >
          {slices.map((s, idx) => {
            const isHovered = hoveredIdx === idx;
            return (
              <div
                key={s.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.45rem',
                  padding: '0.22rem 0.4rem',
                  borderRadius: '8px',
                  background: isHovered ? '#f5e8d5' : 'transparent',
                  cursor: 'pointer',
                  transition: 'background 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', minWidth: 0 }}>
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: s.color,
                      flexShrink: 0,
                    }}
                  />
                  <span
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      color: '#362210',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                    title={s.label}
                  >
                    {s.label}
                  </span>
                </div>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#6e3b0f', flexShrink: 0 }}>
                  {Math.round(s.pct)}%
                </span>
              </div>
            );
          })}

          {activeSlice && (
            <div
              style={{
                marginTop: '0.25rem',
                paddingTop: '0.35rem',
                borderTop: '1px solid #efe2cf',
                fontSize: '0.72rem',
                fontWeight: 700,
                color: '#7b4817',
              }}
            >
              {activeSlice.label}: ₹{activeSlice.value.toLocaleString('en-IN')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
