import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Activity, Menu, X, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={closeMenu}>
          <span className="brand-icon" aria-hidden="true">
            <Activity size={20} strokeWidth={2.5} />
          </span>
          <span className="brand-text">
            <strong>MediQueue</strong>
            <small>Smart Hospital Tokens</small>
          </span>
        </Link>

        <button
          type="button"
          className="menu-toggle"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label="Toggle navigation menu"
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
          <NavLink to="/" end onClick={closeMenu} className="nav-link">
            Home
          </NavLink>
          <NavLink to="/register" onClick={closeMenu} className="nav-link">
            Generate Token
          </NavLink>
          <NavLink to="/queue" onClick={closeMenu} className="nav-link">
            Check Queue
          </NavLink>

          <span className="nav-divider" aria-hidden="true" />

          {isAuthenticated ? (
            <>
              <NavLink to="/admin" end onClick={closeMenu} className="nav-link">
                Dashboard
              </NavLink>
              <NavLink to="/admin/queue" onClick={closeMenu} className="nav-link">
                Manage Queue
              </NavLink>
              <div className="nav-user">
                <span className="nav-user-pill" title={user?.email}>
                  <ShieldCheck size={14} />
                  {user?.name?.split(' ')[0] || 'Staff'}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-ghost btn-sm"
                >
                  <LogOut size={15} />
                  Sign out
                </button>
              </div>
            </>
          ) : (
            <NavLink
              to="/staff/login"
              onClick={closeMenu}
              className="btn btn-outline btn-sm"
            >
              Staff Login
            </NavLink>
          )}
        </nav>
      </div>
    </header>
  );
}
