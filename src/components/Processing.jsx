import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { XCircle, FileSearch, Sparkles, Loader2 } from "lucide-react";
import { streamGenerate } from "../services/aiService";
import { extractTextsFromFiles } from "../services/fileParser";
import "./Processing.css";

const studyTips = [
  "Spaced repetition can boost retention by up to 200%.",
  "Teaching a concept aloud is one of the fastest ways to learn it.",
  "Handwriting notes activates more of the brain than typing.",
  "Try 25 minutes of focus followed by a 5-minute break.",
  "Sleep consolidates memory — review before bed for better recall.",
  "A 20-minute walk before studying improves focus and performance.",
  "Active recall is roughly 50% more effective than re-reading.",
  "Mild dehydration can cut cognitive performance by up to 25%.",
  "Interleaving topics in one session improves long-term learning.",
  "Explaining in your own words beats memorizing definitions.",
];

const STAGES = ["Reading", "Seeing", "Synthesizing", "Writing"];

export default function Processing({
  apiKey,
  mode,
  topic,
  syllabus,
  syllabusFiles,
  materials,
  questionPapers,
  customPrompt,
  streamingOutput,
  onChunk,
  onComplete,
  onError,
  onCancel,
}) {
  const [tip] = useState(
    () => studyTips[Math.floor(Math.random() * studyTips.length)],
  );
  const [isExtracting, setIsExtracting] = useState(true);
  const [progressMessage, setProgressMessage] = useState("");
  const [fileWarnings, setFileWarnings] = useState([]);
  const [stageIndex, setStageIndex] = useState(0);
  const contentRef = useRef(null);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    abortControllerRef.current = new AbortController();

    async function run() {
      try {
        setIsExtracting(true);
        setStageIndex(0);
        const allWarnings = [];

        const onProgress = (current, total, filename) => {
          if (!cancelled) {
            // Ensure we're in the Reading stage while files are being parsed
            setStageIndex(0);
            setProgressMessage(
              `Reading file ${current} of ${total} — ${filename}`,
            );
          }
        };

        /* Stage 0 — Reading: extract text + detect images */
        const syllabusResult =
          syllabusFiles && syllabusFiles.length > 0
            ? await extractTextsFromFiles(syllabusFiles, (c, t, n) =>
                onProgress(c, t, `Syllabus · ${n}`),
              )
            : { texts: [], images: [], warnings: [] };
        allWarnings.push(...syllabusResult.warnings);

        const materialResult =
          materials.length > 0
            ? await extractTextsFromFiles(materials, (c, t, n) =>
                onProgress(c, t, `Material · ${n}`),
              )
            : { texts: [], images: [], warnings: [] };
        allWarnings.push(...materialResult.warnings);

        const questionPaperResult =
          questionPapers.length > 0
            ? await extractTextsFromFiles(questionPapers, (c, t, n) =>
                onProgress(c, t, `Papers · ${n}`),
              )
            : { texts: [], images: [], warnings: [] };
        allWarnings.push(...questionPaperResult.warnings);

        const allImages = [
          ...syllabusResult.images,
          ...materialResult.images,
          ...questionPaperResult.images,
        ];

        if (cancelled) return;
        setFileWarnings(allWarnings);
        setIsExtracting(false);

        /* Stage 1 — Seeing: brief pause if images were detected (vision processing)
           The vision/OCR work is performed as part of extraction or the generation step, but we
           still surface the "Seeing" stage when images exist so the UI doesn't jump straight to
           synthesis/streaming. Wait briefly to make the stage visible before composing. */
        if (allImages.length > 0) {
          setStageIndex(1);
          setProgressMessage(
            `Processing ${allImages.length} image${allImages.length > 1 ? "s" : ""} for vision analysis`,
          );
          // allow the UI a moment to show the Seeing stage; if you later wire up an async
          // image-analysis task, replace this sleep with the real promise.
          await new Promise((r) => setTimeout(r, 600));
        }

        /* Stage 2 — Synthesizing: composing the prompt */
        setStageIndex(2);
        setProgressMessage("Composing prompt");
        const fullSyllabus = [syllabus, ...syllabusResult.texts]
          .filter(Boolean)
          .join("\n\n");
        // small deliberate pause so users can see the Synthesizing stage (helps perception)
        await new Promise((r) => setTimeout(r, 400));

        /* Stage 3 — Writing: streaming generation */
        const fullText = await streamGenerate({
          apiKey,
          mode,
          topic: topic.trim(),
          syllabus: fullSyllabus,
          materialTexts: materialResult.texts,
          questionPaperTexts: questionPaperResult.texts,
          customPrompt,
          images: allImages,
          onChunk,
          signal: abortControllerRef.current.signal,
        });

        if (!cancelled) {
          onComplete(fullText);
        }
      } catch (error) {
        if (!cancelled) {
          onError(error);
        }
      }
    }

    run();

    return () => {
      cancelled = true;
      abortControllerRef.current?.abort();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-scroll streaming content
  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = contentRef.current.scrollHeight;
    }
  }, [streamingOutput]);

  const activeStage = streamingOutput ? 3 : stageIndex;

  return (
    <div className="processing page-enter">
      <div className="processing-card">
        {/* Status header */}
        <div className="processing-head">
          <div className="processing-orb">
            {isExtracting ? (
              <Loader2 size={20} className="spin" />
            ) : (
              <Sparkles size={20} />
            )}
          </div>
          <div className="processing-head-text">
            <span className="eyebrow">
              {isExtracting ? "Reading materials" : "Generating guide"}
            </span>
            <h1 className="processing-title">
              {isExtracting ? "Reading every page" : "Writing your study guide"}
            </h1>
            <p className="processing-sub">
              {isExtracting
                ? progressMessage ||
                  "Parsing your files — text, images, and scanned pages."
                : "Synthesizing everything into one coherent guide. Usually 10–30 seconds."}
            </p>
          </div>
        </div>

        {/* Stage tracker */}
        <ol className="stages">
          {STAGES.map((label, i) => (
            <li
              key={label}
              className={`stage ${i < activeStage ? "done" : ""} ${i === activeStage ? "active" : ""} ${i > activeStage ? "todo" : ""}`}
            >
              <span className="stage-mark">
                {i < activeStage ? "✓" : String(i + 1).padStart(2, "0")}
              </span>
              <span className="stage-label">{label}</span>
            </li>
          ))}
        </ol>

        {/* Warnings */}
        {fileWarnings.length > 0 && (
          <div className="proc-warnings">
            {fileWarnings.map((w, i) => (
              <div key={i} className="proc-warning">
                <FileSearch size={14} />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}

        {/* Live preview */}
        {streamingOutput ? (
          <div className="stream-preview">
            <div className="stream-preview-label">
              <span className="dot-live" /> Live preview
            </div>
            <div className="stream-content prose" ref={contentRef}>
              <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkMath]}
                rehypePlugins={[rehypeKatex]}
              >
                {streamingOutput}
              </ReactMarkdown>
              <span className="cursor" aria-hidden="true" />
            </div>
          </div>
        ) : (
          <div className="proc-tip">
            <span className="proc-tip-label">While you wait</span>
            <p className="proc-tip-text">{tip}</p>
          </div>
        )}

        <button
          className="btn btn-ghost proc-cancel"
          onClick={() => {
            abortControllerRef.current?.abort();
            if (onCancel) onCancel();
          }}
        >
          <XCircle size={15} />
          Cancel
        </button>
      </div>
    </div>
  );
}
