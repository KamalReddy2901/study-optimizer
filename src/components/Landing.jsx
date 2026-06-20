import { Settings, Clock, ArrowRight, FileText, ScanText, Layers, ShieldCheck } from 'lucide-react';
import Brand from './Brand';
import ModeIcon from './ModeIcon';
import { MODES } from '../modes';
import './Landing.css';

const PIPELINE = [
  { icon: FileText, label: 'Read', note: 'Text layers, scanned pages, images — all parsed in-browser.' },
  { icon: ScanText, label: 'See', note: 'Diagram and chart pages are rendered for AI vision, not skipped.' },
  { icon: Layers, label: 'Synthesize', note: 'Syllabus, materials, and past papers become one context.' },
];

const FEATURES = [
  {
    icon: Layers,
    title: 'Cross-document synthesis',
    body: 'Syllabus defines scope, materials provide content, question papers reveal patterns — combined in a single pass.',
  },
  {
    icon: ScanText,
    title: 'Understands diagrams',
    body: 'Pages with charts or figures are detected and sent to vision AI. Visual content is interpreted, not ignored.',
  },
  {
    icon: ShieldCheck,
    title: 'Runs in your browser',
    body: 'No account, no backend, no upload to a server. Your files never leave your device except to call the API.',
  },
  {
    icon: FileText,
    title: 'No artificial limits',
    body: 'Upload as many documents as you need. A 1M-token context window handles large batches in one request.',
  },
];

export default function Landing({ onSelectMode, onOpenSettings, onOpenHistory, hasApiKey }) {
  return (
    <div className="landing">
      <header className="landing-top">
        <Brand variant="full" />
        <div className="landing-top-actions">
          <button className="btn btn-ghost btn-icon" onClick={onOpenHistory} title="History" aria-label="History">
            <Clock size={18} />
          </button>
          <button className="btn btn-ghost btn-icon" onClick={onOpenSettings} title="Settings" aria-label="Settings">
            <Settings size={18} />
          </button>
        </div>
      </header>

      {/* Hero — editorial, not marketing */}
      <section className="hero">
        <div className="hero-status">
          <span className={`status-pill ${hasApiKey ? 'ok' : 'warn'}`}>
            <span className="dot" />
            {hasApiKey ? 'Ready' : 'Add an API key to begin'}
          </span>
          <span className="hero-tag">v2 · rebuild</span>
        </div>

        <h1 className="hero-headline">
          Turn scattered notes into
          <br />
          <span className="hero-headline-accent">one study guide.</span>
        </h1>

        <p className="hero-lede">
          Upload your PDFs, slides, scans, and question papers. Study Optimizer reads every page,
          sees the diagrams, cross-references the syllabus, and writes a single, exam-ready guide —
          in seconds, entirely in your browser.
        </p>

        <div className="hero-cta">
          <button
            className="btn btn-primary btn-lg"
            onClick={() => onSelectMode('understand')}
            disabled={!hasApiKey}
          >
            Start studying
            <ArrowRight size={17} />
          </button>
          {!hasApiKey && (
            <button className="btn btn-secondary btn-lg" onClick={onOpenSettings}>
              Add API key — it’s free
            </button>
          )}
        </div>
      </section>

      {/* Mode picker */}
      <section className="modes">
        <div className="modes-head">
          <span className="eyebrow">01 — Choose a mode</span>
        </div>
        <div className="modes-grid">
          {MODES.map((m, i) => (
            <button
              key={m.id}
              className={`mode-card rise s-${i + 1}`}
              onClick={() => onSelectMode(m.id)}
            >
              <div className="mode-card-top">
                <span className="mode-card-glyph">
                  <ModeIcon name={m.id} size={26} />
                </span>
                <span className="mode-card-index">{String(i + 1).padStart(2, '0')}</span>
              </div>
              <h3 className="mode-card-title">{m.label}</h3>
              <p className="mode-card-tagline">{m.tagline}</p>
              <p className="mode-card-desc">{m.description}</p>
              <span className="mode-card-cta">
                Select
                <ArrowRight size={14} />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Pipeline — how it actually works, no them-vs-us grid */}
      <section className="pipeline">
        <div className="pipeline-head">
          <span className="eyebrow">02 — How it works</span>
          <p className="pipeline-lead">
            Not a chat wrapper. A real document pipeline that decides per page whether to read it as text,
            render it for vision, or run OCR.
          </p>
        </div>
        <ol className="pipeline-steps">
          {PIPELINE.map((step, i) => (
            <li key={i} className="pipeline-step">
              <span className="pipeline-step-num">{String(i + 1).padStart(2, '0')}</span>
              <span className="pipeline-step-icon"><step.icon size={18} /></span>
              <div>
                <div className="pipeline-step-label">{step.label}</div>
                <div className="pipeline-step-note">{step.note}</div>
              </div>
              {i < PIPELINE.length - 1 && <span className="pipeline-step-line" aria-hidden="true" />}
            </li>
          ))}
        </ol>
      </section>

      {/* Feature grid — quiet, scannable */}
      <section className="features">
        <div className="features-head">
          <span className="eyebrow">03 — What you get</span>
        </div>
        <div className="features-grid">
          {FEATURES.map((f, i) => (
            <div key={i} className="feature">
              <span className="feature-icon"><f.icon size={18} /></span>
              <h4 className="feature-title">{f.title}</h4>
              <p className="feature-body">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="landing-foot">
        <span className="rule" />
        <p className="landing-foot-text">
          Built for students who’d rather learn than organize. Runs entirely in your browser.
        </p>
      </footer>
    </div>
  );
}
