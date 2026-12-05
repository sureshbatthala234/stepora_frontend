import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ChangePasswordModal from './ChangePasswordModal';

export default function Header() {
  const { user, role, isAdmin, cartCount, logout } = useAuth();
  // Single active header overlay: 'user-menu' | 'change-password' | null
  const [activeMenu, setActiveMenu] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const userMenuRef = useRef(null);

  const dropdownOpen = activeMenu === 'user-menu';
  const changePasswordOpen = activeMenu === 'change-password';

  // Close any open menu on route change
  useEffect(() => {
    setActiveMenu(null);
  }, [location.pathname]);

  // Close user dropdown on outside click, Escape, or when another overlay (e.g. ChatBox) opens
  useEffect(() => {
    const handleCloseOverlays = (e) => {
      if (e.detail?.source !== 'header') {
        setActiveMenu(null);
      }
    };
    window.addEventListener('stepora:close-overlays', handleCloseOverlays);
    return () => window.removeEventListener('stepora:close-overlays', handleCloseOverlays);
  }, []);

  useEffect(() => {
    if (!dropdownOpen) return undefined;

    const handlePointerDown = (e) => {
      if (userMenuRef.current && userMenuRef.current.contains(e.target)) {
        return;
      }
      setActiveMenu(null);
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActiveMenu(null);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [dropdownOpen]);

  const toggleMenu = (menuName) => {
    setActiveMenu((prev) => {
      const next = prev === menuName ? null : menuName;
      if (next !== null) {
        window.dispatchEvent(
          new CustomEvent('stepora:close-overlays', { detail: { source: 'header' } })
        );
      }
      return next;
    });
  };

  const closeAllMenus = () => {
    setActiveMenu(null);
    window.dispatchEvent(
      new CustomEvent('stepora:close-overlays', { detail: { source: 'header' } })
    );
  };

  const handleRouteToggleClick = (e, targetPath) => {
    const hadOpenMenu = activeMenu !== null;
    closeAllMenus();
    if (!hadOpenMenu && location.pathname === targetPath) {
      e.preventDefault();
      navigate('/');
    }
  };

  const handleLogout = async () => {
    await logout();
    closeAllMenus();
    navigate('/login');
  };

  return (
    <header className="site-header">
      <div className="container header-inner">
        {/* Brand Logo */}
        <Link to="/" className="brand-logo" onClick={closeAllMenus}>
          <div className="brand-logo-icon">👟</div>
          <span>Stepora</span>
        </Link>

        {/* Centered Navigation Tabs (matching reference top bar) */}
        <nav className="header-center-tabs">
          <Link
            to="/"
            className={`header-tab-link ${location.pathname === '/' ? 'active' : ''}`}
            onClick={closeAllMenus}
          >
            <span>👟</span>
            <span>Products</span>
          </Link>

          {user && !isAdmin && (
            <>
              <Link
                to="/cart"
                className={`header-tab-link ${location.pathname === '/cart' ? 'active' : ''}`}
                title="Shopping Cart"
                onClick={(e) => handleRouteToggleClick(e, '/cart')}
              >
                <span>🛒</span>
                <span>Cart</span>
                {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
              </Link>

              <Link
                to="/orders"
                className={`header-tab-link ${location.pathname === '/orders' ? 'active' : ''}`}
                title="My Orders"
                onClick={(e) => handleRouteToggleClick(e, '/orders')}
              >
                <span>📦</span>
                <span>My Orders</span>
              </Link>
            </>
          )}

          {user && isAdmin && (
            <Link
              to="/admin/dashboard"
              className="header-tab-link"
              onClick={closeAllMenus}
            >
              <span>⚡</span>
              <span>Admin Dashboard</span>
            </Link>
          )}
        </nav>

        {/* Right User Profile / Auth Actions */}
        <div className="header-nav">
          {user ? (
            <div className="user-menu-wrapper" ref={userMenuRef}>
              <button
                type="button"
                className="user-menu-btn"
                onClick={() => toggleMenu('user-menu')}
              >
                <span className="user-avatar-circle">
                  {user.charAt(0).toUpperCase()}
                </span>
                <span>{user}</span>
                <span style={{ fontSize: '0.7rem' }}>▼</span>
              </button>

              {dropdownOpen && (
                <div className="user-dropdown">
                  <div style={{ padding: '0.4rem 0.85rem', fontSize: '0.75rem', color: '#8c6d52' }}>
                    Signed in as <strong>{user}</strong> ({role})
                  </div>

                  {isAdmin ? (
                    <Link
                      to="/admin/dashboard"
                      className="dropdown-item"
                      onClick={closeAllMenus}
                    >
                      <span>⚡</span> Admin Dashboard
                    </Link>
                  ) : (
                    <Link
                      to="/orders"
                      className="dropdown-item"
                      onClick={(e) => handleRouteToggleClick(e, '/orders')}
                    >
                      <span>📦</span> My Orders
                    </Link>
                  )}

                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => toggleMenu('change-password')}
                  >
                    <span>🔑</span> Reset Password
                  </button>

                  <button
                    type="button"
                    className="dropdown-item logout"
                    onClick={handleLogout}
                  >
                    <span>🚪</span> Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <Link
                to="/login"
                className={`nav-link ${location.pathname === '/login' ? 'active' : ''}`}
                onClick={(e) => handleRouteToggleClick(e, '/login')}
              >
                Login
              </Link>
              <Link
                to="/register"
                className={`nav-link ${location.pathname === '/register' ? 'active' : ''}`}
                onClick={(e) => handleRouteToggleClick(e, '/register')}
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>

      <ChangePasswordModal
        isOpen={changePasswordOpen}
        onClose={closeAllMenus}
      />
    </header>
  );
}
