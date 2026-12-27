import React from 'react';
import { Link } from 'react-router-dom';
import { Activity } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <span className="brand-icon brand-icon-sm" aria-hidden="true">
            <Activity size={16} strokeWidth={2.5} />
          </span>
          <div>
            <strong>MediQueue</strong>
            <p className="footer-note">
              Demo application for educational purposes only. Do not submit real patient medical
              records or sensitive personal information.
            </p>
          </div>
        </div>
        <div className="footer-links">
          <Link to="/register">Get Token</Link>
          <Link to="/queue">Live Queue</Link>
          <Link to="/staff/login">Staff Portal</Link>
        </div>
      </div>
    </footer>
  );
}
