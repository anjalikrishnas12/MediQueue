import React, { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Printer, Clock, PlusCircle, ArrowLeft } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import { formatLocalDateTime } from '../constants/hospital';

export default function TokenConfirmationPage() {
  const location = useLocation();

  const token = useMemo(() => {
    if (location.state?.token) {
      return location.state.token;
    }
    try {
      const saved = sessionStorage.getItem('mediqueue_last_token');
      return saved ? JSON.parse(saved) : null;
    } catch (_err) {
      return null;
    }
  }, [location.state]);

  if (!token) {
    return (
      <div className="container page-container">
        <div className="card empty-card">
          <h2>No recent token found</h2>
          <p>Register a walk-in visit to receive your hospital queue token.</p>
          <div className="empty-card-actions">
            <Link to="/register" className="btn btn-primary">
              Generate Token
            </Link>
            <Link to="/queue" className="btn btn-outline">
              Check Live Queue
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container page-container confirmation-wrapper">
      <div className="confirmation-header">
        <span className="success-circle" aria-hidden="true">
          <CheckCircle2 size={32} />
        </span>
        <h1>Token Generated Successfully</h1>
        <p>Please save or print your token number and watch the queue display.</p>
      </div>

      <section className="ticket-card" aria-label="Hospital queue token">
        <div className="ticket-top">
          <div>
            <span className="ticket-brand">MediQueue • Walk-in Token</span>
            <p className="ticket-dept">{token.department}</p>
          </div>
          <StatusBadge status={token.status || 'Waiting'} />
        </div>

        <div className="ticket-number-block">
          <span className="ticket-number-label">Your Token Number</span>
          <div className="ticket-number">{token.tokenNumber}</div>
        </div>

        <div className="ticket-details">
          <div className="ticket-detail">
            <small>Patient Name</small>
            <strong>{token.patientName}</strong>
          </div>
          <div className="ticket-detail">
            <small>Department</small>
            <strong>{token.department}</strong>
          </div>
          <div className="ticket-detail">
            <small>Date &amp; Time</small>
            <strong>{formatLocalDateTime(token.createdAt || token.visitDate, token.timezone)}</strong>
          </div>
          <div className="ticket-detail">
            <small>Visit Type</small>
            <strong>{token.visitType || 'Walk-in'}</strong>
          </div>
          <div className="ticket-detail">
            <small>Status</small>
            <strong>{token.status || 'Waiting'}</strong>
          </div>
          <div className="ticket-detail">
            <small>Timezone</small>
            <strong>{token.timezone || 'Local'}</strong>
          </div>
        </div>

        <div className="ticket-footer-note">
          Arrive near the {token.department} consultation room when your token number approaches.
        </div>
      </section>

      <div className="confirmation-actions no-print">
        <button type="button" onClick={() => window.print()} className="btn btn-outline">
          <Printer size={17} />
          Print Token
        </button>
        <Link
          to={`/queue?department=${encodeURIComponent(token.department)}&token=${encodeURIComponent(
            token.tokenNumber
          )}`}
          className="btn btn-primary"
        >
          <Clock size={17} />
          Track My Queue
        </Link>
        <Link to="/register" className="btn btn-ghost">
          <PlusCircle size={17} />
          Generate Another
        </Link>
      </div>

      <div className="text-center no-print" style={{ marginTop: '1rem' }}>
        <Link to="/" className="text-link text-link-muted">
          <ArrowLeft size={15} /> Back to home
        </Link>
      </div>
    </div>
  );
}
