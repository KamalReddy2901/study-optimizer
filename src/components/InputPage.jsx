import {
  ArrowLeft,
  Zap,
  Settings,
  AlertCircle,
  AlertTriangle,
  Sparkles,
  BookOpen,
  ListChecks,
  MessageSquare,
  Info,
} from "lucide-react";
import FileUpload from "./FileUpload";
import ModeIcon from "./ModeIcon";
import { getMode } from "../modes";
import "./InputPage.css";

export default function InputPage({
  mode,
  topic,
  setTopic,
  syllabus,
  setSyllabus,
  syllabusFiles,
  setSyllabusFiles,
  materials,
  setMaterials,
  questionPapers,
  setQuestionPapers,
  customPrompt,
  setCustomPrompt,
  onBack,
  onGenerate,
  apiKey,
  onOpenSettings,
  error,
}) {
  const m = getMode(mode);

  const hasTopic = topic.trim();
  const hasSyllabus =
    syllabus.trim() || (syllabusFiles && syllabusFiles.length > 0);
  const hasMaterials = materials.length > 0;
  const hasCustomPrompt = mode === "custom" && customPrompt.trim();
  const hasQuestionPapers = mode === "exam" && questionPapers.length > 0;

  const canGenerate =
    apiKey &&
    (hasTopic ||
      hasSyllabus ||
      hasMaterials ||
      hasCustomPrompt ||
      hasQuestionPapers);

  return (
    <div className="input-page page-enter">
      <header className="input-header">
        <button
          className="btn btn-ghost btn-icon"
          onClick={onBack}
          title="Back"
          aria-label="Back"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="input-header-info">
          <div className="input-header-eyebrow">
            <span className="input-header-glyph">
              <ModeIcon name={mode} size={15} />
            </span>
            {m.label} mode
          </div>
          <h1 className="input-header-title">
            {mode === "understand" && "Build your study guide"}
            {mode === "exam" && "Create exam-focused material"}
            {mode === "custom" && "Your custom request"}
          </h1>
          <p className="input-header-sub">{m.value}</p>
        </div>
        <button
          className="btn btn-ghost btn-icon"
          onClick={onOpenSettings}
          title="Settings"
          aria-label="Settings"
        >
          <Settings size={18} />
        </button>
      </header>

      {!apiKey && (
        <div
          className="input-warn"
          onClick={onOpenSettings}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              if (e.key === " ") e.preventDefault();
              onOpenSettings();
            }
          }}
          role="button"
          tabIndex={0}
        >
          <AlertTriangle size={17} />
          <span>
            <strong>No API key set.</strong> Click to add your free key before
            generating.
          </span>
        </div>
      )}

      {error && (
        <div className="input-error">
          <AlertCircle size={17} />
          <span>{error.message || error}</span>
        </div>
      )}

      <div className="input-grid">
        {/* Topic — optional, secondary position */}
        <section className="input-block input-block--minor rise s-1">
          <div className="block-head">
            <span className="block-glyph">
              <BookOpen size={15} />
            </span>
            <label htmlFor="topic" className="block-label">
              Topic
            </label>
            <span className="block-optional">Optional</span>
          </div>
          <input
            id="topic"
            className="field"
            type="text"
            placeholder="e.g. Data Structures — leave blank to auto-detect"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
        </section>

        {/* Materials — the hero input */}
        <section className="input-block input-block--major rise s-2">
          <div className="block-head">
            <span className="block-glyph">
              <Sparkles size={15} />
            </span>
            <span className="block-label">Study materials</span>
            {mode === "exam" && <span className="block-tag">scope</span>}
          </div>
          <FileUpload
            files={materials}
            setFiles={setMaterials}
            hint="PDFs, slides, notes, scans — as many as you need"
          />
        </section>

        {/* Exam mode: question papers */}
        {mode === "exam" && (
          <section className="input-block input-block--major rise s-3">
            <div className="block-head">
              <span className="block-glyph">
                <ClipboardList size={15} />
              </span>
              <span className="block-label">Question papers</span>
              <span className="block-tag">focus</span>
            </div>
            <FileUpload
              files={questionPapers}
              setFiles={setQuestionPapers}
              hint="Past papers, question banks, sample papers"
            />
          </section>
        )}

        {/* Custom mode: instructions */}
        {mode === "custom" && (
          <section className="input-block input-block--major rise s-3">
            <div className="block-head">
              <span className="block-glyph">
                <MessageSquare size={15} />
              </span>
              <label htmlFor="customPrompt" className="block-label">
                Your instructions
              </label>
            </div>
            <textarea
              id="customPrompt"
              className="field custom-prompt"
              placeholder={
                "Tell the AI exactly what to do with your materials.\n\nExamples:\n• Make flashcards from these notes\n• Summarize in under 500 words\n• Explain like I’m a beginner\n• Compare Topic A and Topic B in a table"
              }
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              rows={6}
            />
          </section>
        )}

        {/* Syllabus — optional refinement */}
        <section className="input-block input-block--minor rise s-4">
          <div className="block-head">
            <span className="block-glyph">
              <ListChecks size={15} />
            </span>
            <label htmlFor="syllabus" className="block-label">
              Syllabus
            </label>
            <span className="block-optional">Optional</span>
          </div>
          <textarea
            id="syllabus"
            className="field"
            placeholder="Paste your syllabus to define scope, or upload it below."
            value={syllabus}
            onChange={(e) => setSyllabus(e.target.value)}
            rows={3}
          />
          <FileUpload
            files={syllabusFiles}
            setFiles={setSyllabusFiles}
            hint="Syllabus as PDF or image"
          />
        </section>
      </div>

      {/* Helper */}
      <div className="input-helper">
        <Info size={14} />
        <span>{m.nudge} Add at least one source to continue.</span>
      </div>

      {/* Sticky action bar */}
      <div className="input-actions">
        <button className="btn btn-ghost" onClick={onBack}>
          Cancel
        </button>
        <button
          className="btn btn-primary btn-lg"
          onClick={onGenerate}
          disabled={!canGenerate}
        >
          <Zap size={17} />
          Generate guide
        </button>
      </div>
    </div>
  );
}
