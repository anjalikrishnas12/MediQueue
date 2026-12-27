import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Clock,
  Megaphone,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ArrowRight,
  ListChecks,
} from 'lucide-react';
import { DEFAULT_DEPARTMENTS, formatLocalTime } from '../constants/hospital';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import AlertMessage from '../components/AlertMessage';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [recentTokens, setRecentTokens] = useState([]);
  const [selectedCallDept, setSelectedCallDept] = useState('All');
  const [loading, setLoading] = useState(true);
  const [callingNext, setCallingNext] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);

  const loadDashboard = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [summaryRes, tokensRes] = await Promise.all([
        api.getAdminSummary(),
        api.getAdminTokens(),
      ]);
      setSummary(summaryRes.data);
      setRecentTokens(tokensRes.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load dashboard data.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(false);
  }, [loadDashboard]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const timer = setInterval(() => loadDashboard(true), 15000);
    return () => clearInterval(timer);
  }, [autoRefresh, loadDashboard]);

  const handleCallNext = async () => {
    setCallingNext(true);
    setFeedback(null);
    setError('');
    try {
      const res = await api.callNextToken(selectedCallDept);
      setFeedback({ type: 'success', message: res.message });
      await loadDashboard(true);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Could not call next patient.' });
    } finally {
      setCallingNext(false);
    }
  };

  const totals = summary?.totals || {
    total: 0,
    Waiting: 0,
    Called: 0,
    Completed: 0,
    Cancelled: 0,
  };

  const deptList = summary?.departments || DEFAULT_DEPARTMENTS.map((d) => ({
    department: d.name,
    prefix: d.prefix,
    total: 0,
    Waiting: 0,
    Called: 0,
    Completed: 0,
    Cancelled: 0,
  }));

  const activeTokens = recentTokens
    .filter((t) => t.status === 'Called' || t.status === 'Waiting')
    .slice(0, 6);

  return (
    <div className="container page-container">
      <div className="page-header-row">
        <div>
          <span className="page-eyebrow">Staff Portal</span>
          <h1>Admin Dashboard</h1>
          <p>
            Welcome back, <strong>{user?.name || 'Staff'}</strong>.
            {summary?.dateKey ? ` Showing today's queue (${summary.dateKey}, ${summary.timezone}).` : ''}
          </p>
        </div>

        <div className="header-actions">
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            Auto-refresh
          </label>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => loadDashboard(false)}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
          <Link to="/admin/queue" className="btn btn-primary btn-sm">
            <ListChecks size={15} />
            Manage Queue
          </Link>
        </div>
      </div>

      <AlertMessage
        type={feedback?.type || 'info'}
        message={feedback?.message}
        onClose={() => setFeedback(null)}
      />
      <AlertMessage type="error" message={error} onClose={() => setError('')} />

      {loading ? (
        <LoadingSpinner label="Loading today's hospital summary..." />
      ) : (
        <>
          {/* Summary metrics */}
          <section className="stats-grid" aria-label="Today's token counts">
            <div className="stat-card">
              <div className="stat-icon stat-slate">
                <Users size={20} />
              </div>
              <div>
                <span className="stat-label">Total Today</span>
                <strong className="stat-value">{totals.total}</strong>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon stat-amber">
                <Clock size={20} />
              </div>
              <div>
                <span className="stat-label">Waiting</span>
                <strong className="stat-value">{totals.Waiting}</strong>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon stat-teal">
                <Megaphone size={20} />
              </div>
              <div>
                <span className="stat-label">Called</span>
                <strong className="stat-value">{totals.Called}</strong>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon stat-green">
                <CheckCircle2 size={20} />
              </div>
              <div>
                <span className="stat-label">Completed</span>
                <strong className="stat-value">{totals.Completed}</strong>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon stat-red">
                <XCircle size={20} />
              </div>
              <div>
                <span className="stat-label">Cancelled</span>
                <strong className="stat-value">{totals.Cancelled}</strong>
              </div>
            </div>
          </section>

          {/* Call Next Patient banner */}
          <section className="card call-next-card">
            <div>
              <h2>Call Next Waiting Patient</h2>
              <p>
                Automatically selects the earliest waiting token and updates its status to{' '}
                <strong>Called</strong>.
              </p>
            </div>
            <div className="call-next-controls">
              <select
                value={selectedCallDept}
                onChange={(e) => setSelectedCallDept(e.target.value)}
                aria-label="Select department to call next patient"
              >
                <option value="All">All Departments</option>
                {deptList.map((dept) => (
                  <option key={dept.department} value={dept.department}>
                    {dept.department} ({dept.Waiting} waiting)
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleCallNext}
                disabled={callingNext}
              >
                <Megaphone size={17} />
                {callingNext ? 'Calling...' : 'Call Next Patient'}
              </button>
            </div>
          </section>

          <div className="dashboard-grid">
            {/* Department breakdown */}
            <section className="card">
              <div className="card-header-row">
                <h2>Department Breakdown</h2>
                <Link to="/admin/queue" className="text-link">
                  Full table <ArrowRight size={15} />
                </Link>
              </div>
              <div className="dept-summary-list">
                {deptList.map((dept) => (
                  <div key={dept.department} className="dept-summary-row">
                    <div>
                      <strong>{dept.department}</strong>
                      <small className="dept-prefix-inline">{dept.prefix}</small>
                    </div>
                    <div className="dept-summary-counts">
                      <span className="mini-count mini-waiting">{dept.Waiting} W</span>
                      <span className="mini-count mini-called">{dept.Called} C</span>
                      <span className="mini-count mini-completed">{dept.Completed} D</span>
                    </div>
                    <Link
                      to={`/admin/queue?department=${encodeURIComponent(dept.department)}`}
                      className="btn btn-ghost btn-sm"
                    >
                      Open
                    </Link>
                  </div>
                ))}
              </div>
            </section>

            {/* Active queue snapshot */}
            <section className="card">
              <div className="card-header-row">
                <h2>Active Queue Snapshot</h2>
                <Link to="/admin/queue" className="text-link">
                  Manage all <ArrowRight size={15} />
                </Link>
              </div>
              {activeTokens.length === 0 ? (
                <div className="empty-inline">
                  <p>No active Waiting or Called tokens right now.</p>
                </div>
              ) : (
                <ul className="snapshot-list">
                  {activeTokens.map((token) => (
                    <li key={token._id} className="snapshot-item">
                      <strong className="snapshot-token">{token.tokenNumber}</strong>
                      <div className="snapshot-info">
                        <strong>{token.patientName}</strong>
                        <small>
                          {token.department} • {formatLocalTime(token.createdAt, summary?.timezone)}
                        </small>
                      </div>
                      <StatusBadge status={token.status} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
