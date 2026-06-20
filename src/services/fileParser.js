import * as pdfjsLib from 'pdfjs-dist';
import Tesseract from 'tesseract.js';

// Load the PDF.js worker from the same package so version always matches (fixes "could not read" for all PDFs)
// CDN workers often mismatch the bundled library version and cause getDocument to fail
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

/**
 * Render a PDF page to a base64 image.
 * Uses JPEG at moderate quality to keep payload size reasonable for Gemini.
 * @param {Object} page - The PDF page object.
 * @returns {Promise<{base64: string, mimeType: string}>}
 */
async function renderPageToImage(page) {
    const viewport = page.getViewport({ scale: 1.5 });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    await page.render({ canvasContext: context, viewport: viewport }).promise;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.65);
    const base64 = dataUrl.split(',')[1];
    return { base64, mimeType: 'image/jpeg' };
}

/**
 * Check if a PDF page contains meaningful embedded images (not tiny logos/icons).
 * Looks at image paint operations and checks if at least one image is large enough
 * to be a diagram, chart, or visual content worth sending to Gemini.
 * @param {Object} page - The PDF page object.
 * @returns {Promise<boolean>}
 */
async function pageHasMeaningfulImages(page) {
    try {
        const ops = await page.getOperatorList();
        const imageOps = [
            pdfjsLib.OPS.paintImageXObject,
            pdfjsLib.OPS.paintImageXObjectRepeat,
            pdfjsLib.OPS.paintJpegXObject,
        ];

        for (let i = 0; i < ops.fnArray.length; i++) {
            if (imageOps.includes(ops.fnArray[i])) {
                return true;
            }
        }
        return false;
    } catch {
        return false;
    }
}

// Threshold: if a page has fewer chars than this AND has images, it's likely a
// diagram/chart/figure page worth sending as an image to Gemini's vision.
// Pages with more text than this already have enough content in the text layer.
const IMAGE_PAGE_TEXT_THRESHOLD = 200;

/**
 * Extract text from a PDF file.
 * Strategy:
 *  - Always extract the text layer (fast, accurate, unlimited).
 *  - Only render pages as images when they have images but LITTLE/NO text
 *    (diagram pages, scanned charts, etc.). Pages with text+images already
 *    have the content captured in the text layer.
 *  - OCR is a last resort for pages with no text and no detected images.
 *
 * This lets users upload unlimited documents — text flows through cheaply,
 * and only truly visual pages consume image tokens.
 *
 * @param {File} file - The PDF File object.
 * @returns {Promise<{text: string, images: Array, warning: string|null}>}
 */
export async function extractTextFromPDF(file) {
    try {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const textParts = [];
        const images = []; // base64 page images for Gemini vision
        let usedOCR = false;
        let skippedImagePages = 0;

        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            const pageText = content.items.map(item => item.str).join(' ');
            const textLen = pageText.trim().length;

            // Check if this page contains embedded images
            const hasImages = await pageHasMeaningfulImages(page);

            if (hasImages && textLen <= IMAGE_PAGE_TEXT_THRESHOLD) {
                // Page is primarily visual (diagram, chart, figure) — send to Gemini vision
                try {
                    const img = await renderPageToImage(page);
                    images.push({ ...img, label: `${file.name} — Page ${i}` });
                    // Still include whatever little text there is
                    if (textLen > 0) {
                        textParts.push(`--- Page ${i} (also sent as image) ---\n${pageText}`);
                    }
                } catch (renderErr) {
                    console.warn(`Failed to render page ${i} of "${file.name}":`, renderErr);
                }
            } else if (hasImages && textLen > IMAGE_PAGE_TEXT_THRESHOLD) {
                // Page has images but plenty of text — text layer is sufficient
                textParts.push(`--- Page ${i} ---\n${pageText}`);
                skippedImagePages++;
            } else if (textLen > 0) {
                // Normal text page
                textParts.push(`--- Page ${i} ---\n${pageText}`);
            } else {
                // No text AND no images — try OCR as last resort
                try {
                    const { base64, mimeType } = await renderPageToImage(page);
                    const dataUrl = `data:${mimeType};base64,${base64}`;
                    const ocrResult = await Tesseract.recognize(dataUrl, 'eng');
                    if (ocrResult.data.text.trim()) {
                        textParts.push(`--- Page ${i} ---\n${ocrResult.data.text}`);
                        usedOCR = true;
                    }
                } catch (ocrErr) {
                    console.warn(`OCR failed for page ${i}:`, ocrErr);
                }
            }
        }

        const fullText = textParts.join('\n\n');

        if (!fullText.trim() && images.length === 0) {
            return {
                text: '',
                images: [],
                warning: `Could not extract text from "${file.name}" (even with OCR). It might be blank or corrupted.`,
            };
        }

        // Log image processing details to console only (not shown in UI)
        if (images.length > 0) console.log(`[${file.name}] ${images.length} visual page(s) sent for analysis.`);
        if (skippedImagePages > 0) console.log(`[${file.name}] ${skippedImagePages} page(s) had images with text — using text layer.`);

        const warning = usedOCR ? `OCR was used for some pages in "${file.name}" — text may be imperfect.` : null;
        return { text: fullText, images, warning };
    } catch (error) {
        console.error('Error extracting text from PDF:', error);
        const msg = error?.message || String(error);
        const hint =
            msg.includes('worker') || msg.includes('Worker')
                ? ' (PDF worker failed to load — try refreshing the page)'
                : msg.includes('password') || msg.includes('Password')
                  ? ' (PDF may be password-protected)'
                  : '';
        return {
            text: '',
            images: [],
            warning: `Could not read "${file.name}" — it may be corrupted or password-protected. Skipping.${hint}`,
        };
    }
}

/**
 * Extract text from a plain text or markdown file.
 * @param {File} file - The text File object.
 * @returns {Promise<{text: string, warning: string|null}>}
 */
export async function extractTextFromTextFile(file) {
    try {
        const text = await file.text();
        return { text, warning: null };
    } catch (error) {
        console.error('Error reading text file:', error);
        return { text: '', warning: `Failed to read "${file.name}". Skipping.` };
    }
}

/**
 * Extract text from any supported file.
 * @param {File} file - The File object.
 * @returns {Promise<{text: string, warning: string|null}>}
 */
export async function extractTextFromFile(file) {
    const extension = file.name.split('.').pop().toLowerCase();

    switch (extension) {
        case 'pdf':
            return extractTextFromPDF(file);
        case 'txt':
        case 'md':
        case 'markdown':
        case 'text':
            return { ...await extractTextFromTextFile(file), images: [] };
        case 'png':
        case 'jpg':
        case 'jpeg':
        case 'webp': {
            // For standalone images, send directly to Gemini vision instead of OCR
            const arrayBuffer = await file.arrayBuffer();
            const bytes = new Uint8Array(arrayBuffer);
            // Chunk the conversion to avoid call stack overflow on large files
            let binary = '';
            const chunkSize = 8192;
            for (let i = 0; i < bytes.length; i += chunkSize) {
                binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
            }
            const base64 = btoa(binary);
            const mimeType = extension === 'png' ? 'image/png' : extension === 'webp' ? 'image/webp' : 'image/jpeg';
            return { text: '', images: [{ base64, mimeType, label: file.name }], warning: null };
        }
        default:
            try {
                const text = await file.text();
                return { text, images: [], warning: null };
            } catch {
                return { text: '', images: [], warning: `Unsupported file type: .${extension}. Skipping.` };
            }
    }
}

/**
 * Extract text from multiple files.
 * @param {File[]} files - Array of File objects.
 * @param {Function} [onProgress] - Callback for progress updates (current, total, filename).
 * @returns {Promise<{texts: string[], warnings: string[]}>}
 */
export async function extractTextsFromFiles(files, onProgress) {
    const texts = [];
    const images = [];
    const warnings = [];
    let processed = 0;

    for (const file of files) {
        if (onProgress) {
            onProgress(processed + 1, files.length, file.name);
        }

        const result = await extractTextFromFile(file);
        if (result.text) {
            texts.push(result.text);
        }
        if (result.images && result.images.length > 0) {
            images.push(...result.images);
        }
        if (result.warning) {
            warnings.push(result.warning);
        }

        processed++;
    }
    return { texts, images, warnings };
}

/**
 * Check if a file type is supported.
 * @param {File} file
 * @returns {boolean}
 */
export function isSupportedFile(file) {
    const supported = ['pdf', 'txt', 'md', 'markdown', 'text', 'png', 'jpg', 'jpeg', 'webp'];
    const ext = file.name.split('.').pop().toLowerCase();
    return supported.includes(ext);
}

/**
 * Format file size for display.
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
