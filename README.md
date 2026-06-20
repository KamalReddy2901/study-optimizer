# ⚡ Study Optimizer

**Turn scattered study materials into structured, exam-ready study guides — powered by AI.**

---

## The Problem

Students collect mountains of disorganized material: lecture PDFs, handwritten notes, textbook scans, question papers. Before they can even start studying, they spend **hours** manually:

1. Reading through everything to find what's relevant
2. Cross-referencing question papers with study material
3. Figuring out which topics to prioritize
4. Organizing it all into something coherent

This is especially painful when PDFs contain **diagrams, charts, and figures** that are critical to understanding but impossible to search or copy-paste.

**The result:** Students waste more time organizing than actually learning.

## The Solution

Study Optimizer is an intelligent document processing pipeline that:

1. **Ingests any combination of files** — PDFs, images, text files — with no limits on quantity
2. **Extracts content intelligently** — text layer extraction for speed, multimodal AI vision for diagrams/charts, OCR as fallback for scanned docs
3. **Cross-references everything** — combines syllabus + study materials + past question papers into a unified context
4. **Generates structured output** — produces a complete, coherent study guide tailored to your specific mode

### Three Modes for Different Needs

| Mode | What It Does |
|---|---|
| **Understand** | Consolidates all materials into one clear, structured study guide |
| **Exam Prep** | Analyzes your question papers and creates laser-focused, exam-aligned material |
| **Custom** | You tell the AI exactly what to do with your materials |

## What Makes This Different (Not a Wrapper)

This is **not** "upload file → send to ChatGPT → show response." The intelligence is in the pipeline:

### 1. Smart Document Processing Pipeline
- **PDF text extraction** via PDF.js — fast and accurate for text-based PDFs
- **Image detection per page** — uses `getOperatorList()` to detect embedded images (diagrams, charts, figures)
- **Text-density filtering** — pages with images but >200 chars of text use the text layer (efficient); pages with images but little/no text are rendered as images for AI vision analysis
- **OCR fallback** via Tesseract.js — for scanned/handwritten pages with no text layer and no detectable images
- **No artificial limits** — upload as many documents as you want

### 2. Multimodal AI Processing
- Diagram and chart pages are rendered as JPEG and sent alongside text to a multimodal AI model
- The AI sees and interprets visual content (flowcharts, circuit diagrams, graphs, tables-as-images)
- Text and visual content are combined in a single context window for coherent cross-referencing

### 3. Cross-Document Synthesis
- Syllabus defines scope → Materials provide content → Question papers reveal exam patterns
- All three are combined in one prompt with mode-specific system instructions
- The output is a **synthesized** study guide, not a summary of individual files

### 4. Resilient Execution
- Streaming output with live preview
- Automatic retry with exponential backoff on rate limits
- Graceful degradation (OCR fallback, text-only fallback)

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173), add your free API key, and start generating.

### API Key

Get a **free** Google AI API key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey) — no credit card required. Your key is stored locally and never leaves your browser except to call Google's API.

## Tech Stack

React 19 · Vite 7 · Google Generative AI (Gemini 2.5 Flash) · PDF.js · Tesseract.js · react-markdown · KaTeX · Lucide Icons

## Architecture

```
Files (PDF, Images, Text)
    │
    ▼
┌─────────────────────────────┐
│   Document Processing       │
│   ├─ PDF.js text extraction │
│   ├─ Image detection (OPS)  │
│   ├─ Page rendering (JPEG)  │
│   └─ Tesseract.js OCR       │
└─────────────┬───────────────┘
              │
              ▼
┌─────────────────────────────┐
│   Content Assembly          │
│   ├─ Text from all pages    │
│   ├─ Visual pages as images │
│   └─ Cross-doc synthesis    │
└─────────────┬───────────────┘
              │
              ▼
┌─────────────────────────────┐
│   AI Generation (Multimodal)│
│   ├─ Mode-specific prompts  │
│   ├─ Text + image parts     │
│   ├─ Streaming output       │
│   └─ Auto-retry on limits   │
└─────────────┬───────────────┘
              │
              ▼
    Structured Study Guide
    (Markdown + LaTeX + Code)
```
