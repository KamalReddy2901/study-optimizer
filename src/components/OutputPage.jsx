import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import {
  ArrowLeft,
  Copy,
  Download,
  RotateCcw,
  Check,
  Printer,
  Search,
  X,
  Clock,
  Hash,
  FileText,
} from "lucide-react";
import ModeIcon from "./ModeIcon";
import { getMode } from "../modes";
import "./OutputPage.css";

const flattenText = (node) => {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(flattenText).join("");
  if (node?.props?.children) return flattenText(node.props.children);
  return "";
};

export default function OutputPage({
  output,
  mode,
  topic,
  onStartOver,
  onBack,
}) {
  const m = getMode(mode);
  const [showCopyToast, setShowCopyToast] = useState(false);
  const [activeHeadingId, setActiveHeadingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [searchMatchCount, setSearchMatchCount] = useState(0);
  const [readProgress, setReadProgress] = useState(0);
  const contentRef = useRef(null);
  const searchInputRef = useRef(null);
  const topbarRef = useRef(null);
  const searchBarRef = useRef(null);
  const [layoutVars, setLayoutVars] = useState({});

  const stats = useMemo(() => {
    const words = output.split(/\s+/).filter(Boolean).length;
    const readingTimeMin = Math.max(1, Math.ceil(words / 225));
    return { words, readingTimeMin };
  }, [output]);

  const headings = useMemo(() => {
    const lines = output.split("\n");
    const result = [];
    for (const line of lines) {
      const match = line.match(/^(#{1,3})\s+(.+)/);
      if (match) {
        const depth = match[1].length;
        const text = match[2].replace(/[*_`#]/g, "").trim();
        const id = text
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");
        result.push({ depth, text, id });
      }
    }
    return result;
  }, [output]);

  // Measure topbar & search heights and expose as CSS variables so sticky elements
  // (read-progress, search) don't rely on hard-coded offsets.
  useEffect(() => {
    const update = () => {
      const topH = topbarRef.current?.offsetHeight || 0;
      const searchH = showSearch ? searchBarRef.current?.offsetHeight || 0 : 0;
      setLayoutVars({
        "--topbar-height": `${topH}px`,
        "--out-search-height": `${searchH}px`,
      });
    };
    // run after paint to get accurate sizes
    const t = setTimeout(update, 30);
    window.addEventListener("resize", update);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", update);
    };
  }, [showSearch, output]);

  // Active TOC heading via IntersectionObserver
  useEffect(() => {
    if (headings.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveHeadingId(entry.target.id);
          }
        }
      },
      { rootMargin: "-90px 0px -60% 0px", threshold: 0.1 },
    );
    const timer = setTimeout(() => {
      headings.forEach((h) => {
        const el = document.getElementById(h.id);
        if (el) observer.observe(el);
      });
    }, 300);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [headings]);

  // Search highlight
  useEffect(() => {
    if (!contentRef.current) return;
    contentRef.current
      .querySelectorAll("mark.search-highlight")
      .forEach((el) => {
        const parent = el.parentNode;
        parent.replaceChild(document.createTextNode(el.textContent), el);
        parent.normalize();
      });

    if (!searchQuery.trim()) {
      setSearchMatchCount(0); // eslint-disable-line react-hooks/set-state-in-effect
      return;
    }

    let count = 0;
    const walk = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const regex = new RegExp(
          `(${searchQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`,
          "gi",
        );
        const text = node.textContent;
        if (regex.test(text)) {
          regex.lastIndex = 0;
          const frag = document.createDocumentFragment();
          let lastIndex = 0;
          let match;
          while ((match = regex.exec(text)) !== null) {
            if (match.index > lastIndex) {
              frag.appendChild(
                document.createTextNode(text.slice(lastIndex, match.index)),
              );
            }
            const mark = document.createElement("mark");
            mark.className = "search-highlight";
            mark.textContent = match[1];
            frag.appendChild(mark);
            count++;
            lastIndex = regex.lastIndex;
            if (match[1].length === 0) regex.lastIndex++;
          }
          if (lastIndex < text.length) {
            frag.appendChild(document.createTextNode(text.slice(lastIndex)));
          }
          node.parentNode.replaceChild(frag, node);
        }
      } else if (
        node.nodeType === Node.ELEMENT_NODE &&
        !["SCRIPT", "STYLE", "MARK"].includes(node.tagName)
      ) {
        Array.from(node.childNodes).forEach(walk);
      }
    };
    walk(contentRef.current);
    if (searchMatchCount !== count) setSearchMatchCount(count);
  }, [searchQuery, searchMatchCount]);

  // Ctrl/Cmd+F
  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "f") {
        e.preventDefault();
        setShowSearch(true);
        setTimeout(() => searchInputRef.current?.focus(), 50);
      }
      if (e.key === "Escape" && showSearch) {
        setShowSearch(false);
        setSearchQuery("");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [showSearch]);

  // Reading progress
  useEffect(() => {
    const update = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight =
        document.documentElement.scrollHeight -
        document.documentElement.clientHeight;
      if (docHeight <= 0) {
        setReadProgress(0);
        return;
      }
      setReadProgress(
        Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)),
      );
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [output]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(output);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = output;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setShowCopyToast(true);
    setTimeout(() => setShowCopyToast(false), 2000);
  };

  const handleDownload = () => {
    const fileName = topic
      ? `${topic.replace(/[^a-zA-Z0-9\s]/g, "").replace(/\s+/g, "_")}_study_guide.md`
      : "study_guide.md";
    const blob = new Blob([output], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const scrollToHeading = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const headingRenderer = useCallback((level) => {
    const Tag = `h${level}`;
    return function HeadingComponent({ children }) {
      // Use the same flattenText logic used elsewhere to produce stable IDs even when
      // heading children contain nested elements or emoji.
      const text = flattenText(children);
      const id = text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      return <Tag id={id}>{children}</Tag>;
    };
  }, []);

  return (
    <div className="output-page" style={layoutVars}>
      {/* Top bar */}
      <header className="output-topbar" ref={topbarRef}>
        <button
          className="btn btn-ghost btn-icon"
          onClick={onBack}
          title="Back"
          aria-label="Back"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="output-topbar-info">
          <span className="output-topbar-mode">
            <span className="output-topbar-glyph">
              <ModeIcon name={mode} size={14} />
            </span>
            {m.label}
          </span>
          <span className="output-topbar-topic">{topic || "Study guide"}</span>
        </div>
        <div className="output-topbar-actions">
          <button
            className={`btn btn-ghost btn-icon ${showSearch ? "active" : ""}`}
            onClick={() => {
              setShowSearch(!showSearch);
              if (!showSearch)
                setTimeout(() => searchInputRef.current?.focus(), 50);
              else setSearchQuery("");
            }}
            title="Search (Ctrl+F)"
            aria-label="Search"
          >
            <Search size={16} />
          </button>
          <button
            className="btn btn-secondary"
            onClick={handleCopy}
            title="Copy"
          >
            <Copy size={15} />
            <span className="hide-sm">Copy</span>
          </button>
          <button
            className="btn btn-secondary"
            onClick={handleDownload}
            title="Download as Markdown"
          >
            <Download size={15} />
            <span className="hide-sm">Download</span>
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => window.print()}
            title="Print"
          >
            <Printer size={15} />
            <span className="hide-md">Print</span>
          </button>
          <button className="btn btn-primary" onClick={onStartOver} title="New">
            <RotateCcw size={15} />
            New
          </button>
        </div>
      </header>

      {/* Reading progress */}
      <div className="read-progress" aria-hidden="true">
        <div
          className="read-progress-fill"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      {/* Search bar */}
      {showSearch && (
        <div className="out-search" ref={searchBarRef}>
          <Search size={15} className="out-search-icon" />
          <input
            ref={searchInputRef}
            className="out-search-input"
            type="text"
            placeholder="Search in document…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setShowSearch(false);
                setSearchQuery("");
              }
            }}
          />
          {searchQuery && (
            <span className="out-search-count">
              {searchMatchCount} {searchMatchCount === 1 ? "match" : "matches"}
            </span>
          )}
          <button
            className="btn btn-ghost btn-icon out-search-close"
            onClick={() => {
              setShowSearch(false);
              setSearchQuery("");
            }}
            aria-label="Close search"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className="output-body">
        {headings.length > 3 && (
          <aside className="output-toc">
            <div className="toc-head">
              <span className="eyebrow">Contents</span>
            </div>
            <ul className="toc-list">
              {headings.map((h, i) => (
                <li key={i}>
                  <button
                    className={`toc-link depth-${h.depth}${activeHeadingId === h.id ? " active" : ""}`}
                    onClick={() => scrollToHeading(h.id)}
                    title={h.text}
                  >
                    {h.text}
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        )}

        <main className="output-content">
          {/* Hero */}
          <section className="out-hero">
            <span className="out-hero-kicker">
              <span className="out-hero-glyph">
                <ModeIcon name={mode} size={15} />
              </span>
              {m.label} guide
            </span>
            <h1 className="out-hero-title">{topic || "Your study guide"}</h1>
            <p className="out-hero-sub">
              Structured for quick revision, deeper understanding, and faster
              recall.
            </p>
            <div className="out-hero-meta">
              <span className="meta-chip">
                <FileText size={13} /> {stats.words.toLocaleString()} words
              </span>
              <span className="meta-chip">
                <Clock size={13} /> ~{stats.readingTimeMin} min read
              </span>
              <span className="meta-chip">
                <Hash size={13} /> {headings.length} sections
              </span>
            </div>
          </section>

          {/* Rendered guide */}
          <article className="out-shell prose" ref={contentRef}>
            <ReactMarkdown
              remarkPlugins={[remarkGfm, remarkMath]}
              rehypePlugins={[rehypeKatex]}
              components={{
                h1: headingRenderer(1),
                h2: headingRenderer(2),
                h3: headingRenderer(3),
                h4: headingRenderer(4),
                blockquote: ({ children }) => {
                  const text = flattenText(children);
                  let tone = "note";
                  if (text.includes("⚠️")) tone = "warning";
                  else if (text.includes("✅")) tone = "success";
                  else if (text.includes("💡")) tone = "insight";
                  else if (text.includes("🔴")) tone = "priority";
                  return (
                    <blockquote className={`callout callout-${tone}`}>
                      {children}
                    </blockquote>
                  );
                },
                table: ({ children }) => (
                  <div className="table-wrap">
                    <table>{children}</table>
                  </div>
                ),
                code({ node, className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || "");
                  const isInline =
                    !match &&
                    node?.position?.start?.line === node?.position?.end?.line;
                  return !isInline && match ? (
                    <SyntaxHighlighter
                      style={oneDark}
                      language={match[1]}
                      PreTag="div"
                      customStyle={{
                        borderRadius: "var(--r-md)",
                        fontSize: "0.86em",
                        margin: "1.2rem 0",
                        border: "1px solid var(--border-mid)",
                        background: "var(--ink-1)",
                      }}
                      {...props}
                    >
                      {String(children).replace(/\n$/, "")}
                    </SyntaxHighlighter>
                  ) : (
                    <code className={className} {...props}>
                      {children}
                    </code>
                  );
                },
              }}
            >
              {output}
            </ReactMarkdown>
          </article>
        </main>
      </div>

      {showCopyToast && (
        <div className="copy-toast" role="status">
          <Check size={15} />
          Copied to clipboard
        </div>
      )}
    </div>
  );
}
