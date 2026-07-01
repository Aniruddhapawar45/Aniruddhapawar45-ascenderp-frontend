import { AlertTriangle } from 'lucide-react';

export default function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', onConfirm, onCancel, loading }) {
  if (!open) return null;

  return (
    <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="modal" style={{ maxWidth: 380 }}>
        <div className="modal-body" style={{ paddingTop: 24 }}>
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="stat-icon" style={{ background: 'var(--danger-soft)', color: 'var(--danger)', flexShrink: 0 }}>
              <AlertTriangle size={18} />
            </div>
            <div>
              <h3 style={{ marginBottom: 6 }}>{title}</h3>
              <p style={{ fontSize: 13.5, color: 'var(--text-muted)', margin: 0 }}>{message}</p>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onCancel} disabled={loading}>Cancel</button>
          <button className="btn btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? <span className="spinner" style={{ width: 14, height: 14 }} /> : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
