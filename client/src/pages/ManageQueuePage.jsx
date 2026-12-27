import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  RefreshCw,
  Megaphone,
  Check,
  X,
  RotateCcw,
} from 'lucide-react';
import {
  DEFAULT_DEPARTMENTS,
  TOKEN_STATUSES,
  formatLocalTime,
} from '../constants/hospital';
import { api } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import AlertMessage from '../components/AlertMessage';
import LoadingSpinner from '../components/LoadingSpinner';

export default function ManageQueuePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [department, setDepartment] = useState(searchParams.get('department') || 'All');
  const [status, setStatus] = useState(searchParams.get('status') || 'All');
  const [searchTerm, setSearchTerm] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const [tokens, setTokens] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');
  const [callingNext, setCallingNext] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState('');

  // Debounce search query so typing feels smooth
  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedSearch(searchTerm.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchTokens = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError('');
      try {
        const res = await api.getAdminTokens({
          department,
          status,
          search: appliedSearch,
        });
        setTokens(res.data || []);
        setMeta(res.meta || null);
      } catch (err) {
        setError(err.message || 'Failed to load queue tokens.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [department, status, appliedSearch]
  );

  useEffect(() => {
    fetchTokens(false);
  }, [fetchTokens]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const timer = setInterval(() => fetchTokens(true), 15000);
    return () => clearInterval(timer);
  }, [autoRefresh, fetchTokens]);

  const updateFilterParams = (nextDept, nextStatus) => {
    const params = new URLSearchParams();
    if (nextDept && nextDept !== 'All') params.set('department', nextDept);
    if (nextStatus && nextStatus !== 'All') params.set('status', nextStatus);
    setSearchParams(params, { replace: true });
  };

  const handleStatusChange = async (token, nextStatus) => {
    setUpdatingId(token._id);
    setFeedback(null);
    setError('');
    try {
      const res = await api.updateTokenStatus(token._id, nextStatus);
      setFeedback({ type: 'success', message: res.message });
      await fetchTokens(true);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to update status.' });
    } finally {
      setUpdatingId('');
    }
  };

  const handleCallNext = async () => {
    setCallingNext(true);
    setFeedback(null);
    setError('');
    try {
      const res = await api.callNextToken(department);
      setFeedback({ type: 'success', message: res.message });
      await fetchTokens(true);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'No waiting tokens available.' });
    } finally {
      setCallingNext(false);
    }
  };

  return (
    <div className="container page-container">
      <div className="page-header-row">
        <div>
          <span className="page-eyebrow">Staff Queue Control</span>
          <h1>Manage Today&apos;s Tokens</h1>
          <p>
            Search, filter, call the next waiting patient, and update consultation statuses.
            {meta?.dateKey ? ` Date: ${meta.dateKey} (${meta.timezone}).` : ''}
          </p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleCallNext}
            disabled={callingNext}
          >
            <Megaphone size={15} />
            {callingNext ? 'Calling...' : 'Call Next Patient'}
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => fetchTokens(false)}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>
      </div>

      <AlertMessage
        type={feedback?.type || 'info'}
        message={feedback?.message}
        onClose={() => setFeedback(null)}
      />
      <AlertMessage type="error" message={error} onClose={() => setError('')} />

      {/* Filters bar */}
      <section className="card filter-card">
        <div className="filter-grid">
          <div className="input-with-icon">
            <Search size={17} aria-hidden="true" />
            <input
              type="text"
              placeholder="Search patient name or token (e.g., GM-001)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Search tokens"
            />
          </div>

          <select
            value={department}
            onChange={(e) => {
              const val = e.target.value;
              setDepartment(val);
              updateFilterParams(val, status);
            }}
            aria-label="Filter by department"
          >
            <option value="All">All Departments</option>
            {DEFAULT_DEPARTMENTS.map((dept) => (
              <option key={dept.name} value={dept.name}>
                {dept.name}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              const val = e.target.value;
              setStatus(val);
              updateFilterParams(department, val);
            }}
            aria-label="Filter by status"
          >
            <option value="All">All Statuses</option>
            {TOKEN_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <label className="toggle-label filter-toggle">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            Auto-refresh (15s)
          </label>
        </div>
      </section>

      {/* Token Table */}
      <section className="card table-card">
        <div className="card-header-row">
          <h2>Queue List</h2>
          <span className="count-pill">{tokens.length} token(s)</span>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading tokens..." />
        ) : tokens.length === 0 ? (
          <div className="empty-inline">
            <p>No tokens match the current filters for today.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="queue-table">
              <thead>
                <tr>
                  <th>Token</th>
                  <th>Patient</th>
                  <th>Department</th>
                  <th>Time</th>
                  <th>Status</th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tokens.map((token) => {
                  const busy = updatingId === token._id;
                  return (
                    <tr key={token._id}>
                      <td>
                        <strong className="table-token">{token.tokenNumber}</strong>
                      </td>
                      <td>
                        <div className="table-patient">
                          <strong>{token.patientName}</strong>
                          <small>
                            Age {token.age}
                            {token.gender ? ` • ${token.gender}` : ''}
                            {` • ${token.mobileNumber}`}
                          </small>
                        </div>
                      </td>
                      <td>{token.department}</td>
                      <td>{formatLocalTime(token.createdAt, meta?.timezone)}</td>
                      <td>
                        <StatusBadge status={token.status} />
                      </td>
                      <td>
                        <div className="row-actions">
                          {token.status !== 'Called' && token.status !== 'Completed' && (
                            <button
                              type="button"
                              className="action-btn action-call"
                              disabled={busy}
                              onClick={() => handleStatusChange(token, 'Called')}
                              title="Mark as Called"
                            >
                              <Megaphone size={14} /> Call
                            </button>
                          )}
                          {token.status !== 'Completed' && (
                            <button
                              type="button"
                              className="action-btn action-complete"
                              disabled={busy}
                              onClick={() => handleStatusChange(token, 'Completed')}
                              title="Mark as Completed"
                            >
                              <Check size={14} /> Complete
                            </button>
                          )}
                          {token.status !== 'Cancelled' && token.status !== 'Completed' && (
                            <button
                              type="button"
                              className="action-btn action-cancel"
                              disabled={busy}
                              onClick={() => handleStatusChange(token, 'Cancelled')}
                              title="Cancel token"
                            >
                              <X size={14} /> Cancel
                            </button>
                          )}
                          {(token.status === 'Cancelled' || token.status === 'Called') && (
                            <button
                              type="button"
                              className="action-btn action-reset"
                              disabled={busy}
                              onClick={() => handleStatusChange(token, 'Waiting')}
                              title="Return to Waiting"
                            >
                              <RotateCcw size={14} /> Wait
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
