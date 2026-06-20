import { useState } from 'react';
import { X, Eye, EyeOff, ArrowUpRight } from 'lucide-react';
import './Modal.css';
import './ApiKeyModal.css';

export default function ApiKeyModal({ apiKey: initialKey = '', onSave, onClose }) {
  const [key, setKey] = useState(initialKey);
  const [showKey, setShowKey] = useState(false);

  const handleSave = () => onSave(key.trim());

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSave();
    if (e.key === 'Escape') onClose();
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <button className="btn btn-ghost btn-icon modal-close" onClick={onClose} aria-label="Close">
          <X size={17} />
        </button>

        <div className="modal-eyebrow">Settings</div>
        <h2 className="modal-title">API key</h2>
        <p className="modal-subtitle">
          Study Optimizer runs on Google’s Gemini — fast, capable, and free. Your key is stored only in
          this browser and is never sent anywhere except Google’s API.
        </p>

        <div className="apikey-field">
          <label className="label" htmlFor="apikey">
            Google AI key
            <span className="apikey-free">free</span>
          </label>
          <div className="apikey-input-wrap">
            <input
              id="apikey"
              type={showKey ? 'text' : 'password'}
              className="field apikey-input"
              placeholder="AIza…"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              onKeyDown={handleKeyDown}
              autoFocus
              spellCheck={false}
              autoComplete="off"
            />
            <button
              type="button"
              className="btn btn-ghost btn-icon apikey-toggle"
              onClick={() => setShowKey(!showKey)}
              title={showKey ? 'Hide' : 'Show'}
              aria-label={showKey ? 'Hide key' : 'Show key'}
            >
              {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          <p className="apikey-hint">
            Get a free key at{' '}
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">
              aistudio.google.com/apikey <ArrowUpRight size={12} style={{ display: 'inline', verticalAlign: '-1px' }} />
            </a>{' '}
            — 1M-token context, no card required.
          </p>
        </div>

        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={!key.trim()}>
            Save key
          </button>
        </div>
      </div>
    </div>
  );
}
