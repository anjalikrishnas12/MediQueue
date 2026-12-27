import React from 'react';

const STATUS_CLASS = {
  Waiting: 'badge-waiting',
  Called: 'badge-called',
  Completed: 'badge-completed',
  Cancelled: 'badge-cancelled',
};

export default function StatusBadge({ status }) {
  const cls = STATUS_CLASS[status] || 'badge-waiting';
  return (
    <span className={`status-badge ${cls}`}>
      <span className="status-dot" aria-hidden="true" />
      {status}
    </span>
  );
}
