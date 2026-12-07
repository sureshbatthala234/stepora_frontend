import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);

  const refreshCartCount = useCallback(async () => {
    try {
      const res = await api.get('/api/cart/count');
      setCartCount(res.data.count || 0);
    } catch (err) {
      // If unauthorized or error, count is 0
      setCartCount(0);
    }
  }, []);

  const checkAuth = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/auth/me');
      setUser(res.data.username);
      setRole(res.data.role);
      if (res.data.role === 'CUSTOMER') {
        if (typeof res.data.cartCount === 'number') {
          setCartCount(res.data.cartCount);
        } else {
          refreshCartCount();
        }
      } else {
        setCartCount(0);
      }
    } catch (err) {
      setUser(null);
      setRole(null);
      setCartCount(0);
    } finally {
      setLoading(false);
    }
  }, [refreshCartCount]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setRole(null);
      setCartCount(0);
    };
    window.addEventListener('stepora:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('stepora:unauthorized', handleUnauthorized);
  }, []);

  const customerLogin = async (email, password) => {
    const res = await api.post('/api/auth/login', { email, password });
    setUser(res.data.username);
    setRole(res.data.role);
    if (typeof res.data.cartCount === 'number') {
      setCartCount(res.data.cartCount);
    } else {
      refreshCartCount();
    }
    return res.data;
  };

  const customerRegister = async (username, email, password) => {
    const res = await api.post('/api/auth/register', { username, email, password });
    return res.data;
  };

  const adminLogin = async (email, password) => {
    const res = await api.post('/api/auth/admin/login', { email, password });
    setUser(res.data.username);
    setRole(res.data.role);
    setCartCount(0);
    return res.data;
  };

  const adminRegister = async (username, email, password) => {
    const res = await api.post('/api/auth/admin/register', {
      username,
      email,
      password,
    });
    return res.data;
  };

  const logout = async () => {
    try {
      await api.post('/api/auth/logout');
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setUser(null);
      setRole(null);
      setCartCount(0);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        loading,
        isAuthenticated: !!user,
        isAdmin: role === 'ADMIN',
        isCustomer: role === 'CUSTOMER',
        cartCount,
        setCartCount,
        refreshCartCount,
        checkAuth,
        customerLogin,
        customerRegister,
        adminLogin,
        adminRegister,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
