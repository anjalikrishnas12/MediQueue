import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  RefreshCw,
  Radio,
  Users,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { DEFAULT_DEPARTMENTS, formatLocalTime } from '../constants/hospital';
import { api } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import AlertMessage from '../components/AlertMessage';
import LoadingSpinner from '../components/LoadingSpinner';

export default function CheckQueuePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialDept = searchParams.get('department') || 'General Medicine';
  const initialToken = searchParams.get('token') || '';

  const [departments, setDepartments] = useState(DEFAULT_DEPARTMENTS);
  const [selectedDept, setSelectedDept] = useState(initialDept);
  const [queueData, setQueueData] = useState(null);
  const [loadingQueue, setLoadingQueue] = useState(true);
  const [queueError, setQueueError] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);

  const [lookupInput, setLookupInput] = useState(initialToken);
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState('');
  const [lookingUp, setLookingUp] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .getDepartments()
      .then((res) => {
        if (active && Array.isArray(res.data) && res.data.length > 0) {
          setDepartments(res.data);
          if (!res.data.some((d) => d.name === selectedDept)) {
            setSelectedDept(res.data[0].name);
          }
        }
      })
      .catch(() => {
        // Fallback departments remain active
      });
    return () => {
      active = false;
    };
  }, [selectedDept]);

  const fetchQueue = useCallback(
    async (silent = false) => {
      if (!silent) setLoadingQueue(true);
      setQueueError('');
      try {
        const res = await api.getPublicQueue(selectedDept);
        setQueueData(res.data);
      } catch (err) {
        setQueueError(err.message || 'Unable to load the public queue.');
      } finally {
        if (!silent) setLoadingQueue(false);
      }
    },
    [selectedDept]
  );

  useEffect(() => {
    fetchQueue(false);
  }, [fetchQueue]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const timer = setInterval(() => {
      fetchQueue(true);
    }, 15000);
    return () => clearInterval(timer);
  }, [autoRefresh, fetchQueue]);

  const performLookup = useCallback(async (tokenNum) => {
    const cleaned = tokenNum.trim().toUpperCase();
    if (!cleaned) {
      setLookupError('Please enter a token number (e.g., GM-001).');
      return;
    }
    setLookingUp(true);
    setLookupError('');
    setLookupResult(null);
    try {
      const res = await api.lookupToken(cleaned);
      setLookupResult(res.data);
    } catch (err) {
      setLookupError(err.message || 'Token not found for today.');
    } finally {
      setLookingUp(false);
    }
  }, []);

  useEffect(() => {
    if (initialToken) {
      performLookup(initialToken);
    }
  }, [initialToken, performLookup]);

  const handleDeptChange = (deptName) => {
    setSelectedDept(deptName);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('department', deptName);
    setSearchParams(nextParams, { replace: true });
  };

  const handleLookupSubmit = (e) => {
    e.preventDefault();
    performLookup(lookupInput);
  };

  return (
    <div className="container page-container">
      <div className="page-header-row">
        <div>
          <span className="page-eyebrow">Public Display</span>
          <h1>Check Live Queue</h1>
          <p>View the currently called token and waiting order for each department.</p>
        </div>
        <div className="privacy-chip">
          <ShieldCheck size={15} />
          No mobile numbers or private data shown
        </div>
      </div>

      {/* Token Lookup */}
      <section className="card lookup-card">
        <h2>Find Your Token Status</h2>
        <form className="lookup-form" onSubmit={handleLookupSubmit}>
          <div className="input-with-icon">
            <Search size={18} aria-hidden="true" />
            <input
              type="text"
              placeholder="Enter token number (e.g., GM-001, PED-002)"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              aria-label="Token number"
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={lookingUp}>
            {lookingUp ? 'Checking...' : 'Check Status'}
          </button>
        </form>

        <AlertMessage
          type="error"
          message={lookupError}
          onClose={() => setLookupError('')}
        />

        {lookupResult && (
          <div className="lookup-result">
            <div className="lookup-result-main">
              <span className="lookup-token">{lookupResult.tokenNumber}</span>
              <div>
                <strong>{lookupResult.department}</strong>
                <p>
                  Issued at {formatLocalTime(lookupResult.createdAt, lookupResult.timezone)} •
                  Visitor: {lookupResult.patientDisplay}
                </p>
              </div>
              <StatusBadge status={lookupResult.status} />
            </div>
            <div className="lookup-result-stats">
              <div>
                <small>Currently Called</small>
                <strong>{lookupResult.currentlyCalledToken || 'None yet'}</strong>
              </div>
              <div>
                <small>Waiting Ahead</small>
                <strong>
                  {lookupResult.status === 'Waiting'
                    ? `${lookupResult.waitingAhead} token(s)`
                    : '—'}
                </strong>
              </div>
              <div>
                <small>Date</small>
                <strong>{lookupResult.dateKey}</strong>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Department Tabs & Controls */}
      <section className="queue-controls">
        <div className="dept-tabs" role="tablist" aria-label="Select department">
          {departments.map((dept) => (
            <button
              key={dept.name}
              type="button"
              role="tab"
              aria-selected={selectedDept === dept.name}
              className={`dept-tab ${selectedDept === dept.name ? 'active' : ''}`}
              onClick={() => handleDeptChange(dept.name)}
            >
              {dept.name}
            </button>
          ))}
        </div>

        <div className="refresh-controls">
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            Auto-refresh (15s)
          </label>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => fetchQueue(false)}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>
      </section>

      <AlertMessage
        type="error"
        message={queueError}
        onClose={() => setQueueError('')}
      />

      {loadingQueue ? (
        <LoadingSpinner label={`Loading ${selectedDept} queue...`} />
      ) : queueData ? (
        <div className="queue-board">
          {/* Now Serving */}
          <div className="card now-serving-card">
            <div className="now-serving-label">
              <Radio size={16} />
              Currently Called
            </div>
            {queueData.currentlyCalled ? (
              <>
                <div className="now-serving-token">
                  {queueData.currentlyCalled.tokenNumber}
                </div>
                <p className="now-serving-dept">{queueData.department}</p>
                <p className="now-serving-meta">
                  Visitor: {queueData.currentlyCalled.patientDisplay} • Called at{' '}
                  {formatLocalTime(queueData.currentlyCalled.calledAt, queueData.timezone)}
                </p>
                <StatusBadge status={queueData.currentlyCalled.status} />
              </>
            ) : (
              <div className="now-serving-empty">
                <p className="now-serving-none">—</p>
                <p>No token is currently being called in {queueData.department}.</p>
              </div>
            )}

            <div className="queue-mini-stats">
              <div>
                <Users size={16} />
                <span>{queueData.counts.waiting} Waiting</span>
              </div>
              <div>
                <CheckCircle2 size={16} />
                <span>{queueData.counts.completed} Completed</span>
              </div>
            </div>
            <p className="queue-updated-at">
              Date: {queueData.dateKey} ({queueData.timezone}) • Updated{' '}
              {formatLocalTime(queueData.updatedAt, queueData.timezone)}
            </p>
          </div>

          {/* Waiting List */}
          <div className="card waiting-card">
            <div className="card-header-row">
              <h2>Waiting Queue</h2>
              <span className="count-pill">{queueData.waitingQueue.length} waiting</span>
            </div>

            {queueData.waitingQueue.length === 0 ? (
              <div className="empty-inline">
                <p>There are no waiting tokens in {queueData.department} right now.</p>
              </div>
            ) : (
              <ul className="waiting-list">
                {queueData.waitingQueue.map((item, idx) => (
                  <li key={item.tokenNumber} className="waiting-item">
                    <span className="waiting-pos">#{idx + 1}</span>
                    <strong className="waiting-token">{item.tokenNumber}</strong>
                    <span className="waiting-visitor">{item.patientDisplay}</span>
                    <span className="waiting-time">
                      {formatLocalTime(item.createdAt, queueData.timezone)}
                    </span>
                    <StatusBadge status={item.status} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
