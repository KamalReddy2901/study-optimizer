import { useState, useEffect } from 'react';
import { Clock, Trash2, X, FileText } from 'lucide-react';
import ModeIcon from './ModeIcon';
import { getHistory, deleteHistoryEntry, clearHistory } from '../services/historyService';
import { MODE_MAP } from '../modes';
import './Modal.css';
import './HistoryPanel.css';

const modeLabels = {
  understand: 'Understand',
  exam: 'Exam Prep',
  custom: 'Custom',
};

function formatDate(timestamp) {
  const d = new Date(timestamp);
  const now = new Date();
  const diffMs = now - d;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function HistoryPanel({ onClose, onLoadEntry }) {
  const [entries, setEntries] = useState(() => getHistory());

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const handleDelete = (e, id) => {
    e.stopPropagation();
    const updated = deleteHistoryEntry(id);
    setEntries(updated.sort((a, b) => b.createdAt - a.createdAt));
  };

  const handleClearAll = () => {
    if (window.confirm('Delete all history? This cannot be undone.')) {
      clearHistory();
      setEntries([]);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal history-modal">
        <button className="btn btn-ghost btn-icon modal-close" onClick={onClose} aria-label="Close">
          <X size={17} />
        </button>

        <div className="modal-eyebrow">Library</div>
        <h2 className="modal-title">History</h2>
        <p className="modal-subtitle">Your recent guides. Select one to reopen it.</p>

        {entries.length === 0 ? (
          <div className="history-empty">
            <span className="history-empty-mark"><FileText size={26} /></span>
            <p>No guides yet. Generate your first study guide to see it here.</p>
          </div>
        ) : (
          <>
            <ul className="history-list">
              {entries.map((entry) => (
                <li
                  key={entry.id}
                  className="history-item"
                  onClick={() => onLoadEntry(entry)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && onLoadEntry(entry)}
                >
                  <span className="history-item-glyph">
                    <ModeIcon name={entry.mode} size={15} />
                  </span>
                  <div className="history-item-info">
                    <div className="history-item-title">{entry.topic}</div>
                    <div className="history-item-meta">
                      <span className="history-mode-tag">{modeLabels[entry.mode] || entry.mode}</span>
                      <span className="history-item-words">{entry.wordCount?.toLocaleString() || '—'} words</span>
                      <span className="history-item-time">{formatDate(entry.createdAt)}</span>
                    </div>
                  </div>
                  <button
                    className="history-item-delete"
                    onClick={(e) => handleDelete(e, entry.id)}
                    title="Delete"
                    aria-label="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
            <div className="history-footer">
              <button className="btn btn-ghost history-clear-btn" onClick={handleClearAll}>
                <Trash2 size={13} />
                Clear all
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
