import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="footer-brand-title">👟 Stepora</div>
            <p className="footer-desc">
              Style Begins from the Ground Up, and Every Step You Take Reflects Confidence. Your destination for authentic running shoes, iconic sneakers, luxury formals, and comfort casuals.
            </p>
          </div>

          <div>
            <h4 className="footer-heading">Shop</h4>
            <ul className="footer-links">
              <li><Link to="/">All Footwear</Link></li>
              <li><Link to="/?category=Sneakers">Sneakers</Link></li>
              <li><Link to="/?category=Running+Shoes">Running Shoes</Link></li>
              <li><Link to="/?category=Formal+Shoes">Formal Shoes</Link></li>
              <li><Link to="/?category=Boots">Boots</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="footer-heading">Customer Care</h4>
            <ul className="footer-links">
              <li><a href="#about">About Us</a></li>
              <li><a href="#contact">Contact Support</a></li>
              <li><a href="#terms">Terms & Conditions</a></li>
              <li><a href="#privacy">Privacy Policy</a></li>
              <li><a href="#shipping">Shipping & Returns</a></li>
            </ul>
          </div>

          <div>
            <h4 className="footer-heading">Portal Access</h4>
            <ul className="footer-links">
              <li><Link to="/login">Customer Login</Link></li>
              <li><Link to="/register">Create Account</Link></li>
              <li><Link to="/admin/login">Admin Portal</Link></li>
              <li><Link to="/admin/register">Admin Registration</Link></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <div>&copy; {new Date().getFullYear()} Stepora E-Commerce Inc. All rights reserved.</div>
          <div style={{ display: 'flex', gap: '1.5rem' }}>
            <span>🔒 256-Bit SSL Secured</span>
            <span>💳 Razorpay Verified Gateway</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
