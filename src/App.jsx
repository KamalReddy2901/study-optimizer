import { useState, useCallback } from 'react';
import { Clock, Settings } from 'lucide-react';
import './App.css';
import Brand from './components/Brand';
import Landing from './components/Landing';
import InputPage from './components/InputPage';
import Processing from './components/Processing';
import OutputPage from './components/OutputPage';
import ApiKeyModal from './components/ApiKeyModal';
import HistoryPanel from './components/HistoryPanel';
import { addToHistory } from './services/historyService';

function App() {
  // Navigation state
  const [page, setPage] = useState('landing'); // landing | input | processing | output
  const [mode, setMode] = useState(null); // understand | exam | custom

  // Data state
  const [topic, setTopic] = useState('');
  const [syllabus, setSyllabus] = useState('');
  const [syllabusFiles, setSyllabusFiles] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [questionPapers, setQuestionPapers] = useState([]);
  const [customPrompt, setCustomPrompt] = useState('');
  const [output, setOutput] = useState('');
  const [streamingOutput, setStreamingOutput] = useState('');
  const [error, setError] = useState(null);

  // API key (Gemini — free, powerful, 1M context)
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('gemini_api_key') || '');
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const hasApiKey = !!apiKey;

  const handleSaveApiKey = useCallback((key) => {
    setApiKey(key);
    localStorage.setItem('gemini_api_key', key);
    setShowApiKeyModal(false);
  }, []);

  const handleSelectMode = useCallback((selectedMode) => {
    setMode(selectedMode);
    setPage('input');
  }, []);

  const handleStartGeneration = useCallback(() => {
    setOutput('');
    setStreamingOutput('');
    setError(null);
    setPage('processing');
  }, []);

  const handleGenerationComplete = useCallback((fullText) => {
    setOutput(fullText);
    setPage('output');
    addToHistory({ mode, topic, output: fullText });
  }, [mode, topic]);

  const handleGenerationError = useCallback((err) => {
    setError(err);
    setPage('input');
  }, []);

  const handleStreamChunk = useCallback((_chunk, fullText) => {
    setStreamingOutput(fullText);
  }, []);

  const handleStartOver = useCallback(() => {
    setPage('landing');
    setMode(null);
    setTopic('');
    setSyllabus('');
    setSyllabusFiles([]);
    setMaterials([]);
    setQuestionPapers([]);
    setCustomPrompt('');
    setOutput('');
    setStreamingOutput('');
    setError(null);
  }, []);

  const handleBack = useCallback(() => {
    if (page === 'input') {
      setPage('landing');
      setMode(null);
    } else if (page === 'output') {
      setPage('input');
    }
  }, [page]);

  const handleLoadHistoryEntry = useCallback((entry) => {
    setMode(entry.mode);
    setTopic(entry.topic);
    setOutput(entry.output);
    setPage('output');
    setShowHistory(false);
  }, []);

  const goHome = useCallback(() => {
    setPage('landing');
    setMode(null);
  }, []);

  return (
    <div className="app">
      <div className="bg-field" aria-hidden="true" />

      <div className="app-content">
        {page === 'landing' && (
          <Landing
            onSelectMode={handleSelectMode}
            onOpenSettings={() => setShowApiKeyModal(true)}
            onOpenHistory={() => setShowHistory(true)}
            hasApiKey={hasApiKey}
          />
        )}

        {page !== 'landing' && (
          <header className="topbar">
            <div className="topbar-brand" onClick={goHome} role="button" tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  if (e.key === ' ') e.preventDefault();
                  goHome();
                }
              }}
            >
              <Brand size={28} />
              <span className="brand-word">Study Optimizer</span>
            </div>
            <div className="topbar-spacer" />
            <div className="topbar-actions">
              <span className={`status-pill ${hasApiKey ? 'ok' : 'warn'}`}>
                <span className="dot" />
                {hasApiKey ? 'Connected' : 'No key'}
              </span>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowHistory(true)} title="History" aria-label="History">
                <Clock size={17} />
              </button>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowApiKeyModal(true)} title="Settings" aria-label="Settings">
                <Settings size={17} />
              </button>
            </div>
          </header>
        )}

        {page === 'input' && (
          <InputPage
            mode={mode}
            topic={topic}
            setTopic={setTopic}
            syllabus={syllabus}
            setSyllabus={setSyllabus}
            syllabusFiles={syllabusFiles}
            setSyllabusFiles={setSyllabusFiles}
            materials={materials}
            setMaterials={setMaterials}
            questionPapers={questionPapers}
            setQuestionPapers={setQuestionPapers}
            customPrompt={customPrompt}
            setCustomPrompt={setCustomPrompt}
            onBack={handleBack}
            onGenerate={handleStartGeneration}
            apiKey={apiKey}
            onOpenSettings={() => setShowApiKeyModal(true)}
            error={error}
          />
        )}

        {page === 'processing' && (
          <Processing
            apiKey={apiKey}
            mode={mode}
            topic={topic}
            syllabus={syllabus}
            syllabusFiles={syllabusFiles}
            materials={materials}
            questionPapers={questionPapers}
            customPrompt={customPrompt}
            streamingOutput={streamingOutput}
            onChunk={handleStreamChunk}
            onComplete={handleGenerationComplete}
            onError={handleGenerationError}
            onCancel={() => { setStreamingOutput(''); setPage('input'); }}
          />
        )}

        {page === 'output' && (
          <OutputPage
            output={output}
            mode={mode}
            topic={topic}
            onStartOver={handleStartOver}
            onBack={handleBack}
          />
        )}
      </div>

      {showApiKeyModal && (
        <ApiKeyModal
          apiKey={apiKey}
          onSave={handleSaveApiKey}
          onClose={() => setShowApiKeyModal(false)}
        />
      )}

      {showHistory && (
        <HistoryPanel
          onClose={() => setShowHistory(false)}
          onLoadEntry={handleLoadHistoryEntry}
        />
      )}
    </div>
  );
}

export default App;
