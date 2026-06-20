import { GoogleGenerativeAI } from '@google/generative-ai';
import { getSystemPrompt, buildUserMessage } from '../utils/prompts';

// Gemini 2.5 Flash: 1M context, FREE tier, 2x RPM / 2.5x RPD vs Pro — fast and capable
const MODEL = 'gemini-2.5-flash';
const MAX_OUTPUT_TOKENS = 65536;
const MAX_RETRIES = 3;

/**
 * Create a Gemini client.
 */
function getClient(apiKey) {
    return new GoogleGenerativeAI(apiKey);
}

/**
 * Check if an error is a rate-limit / quota error worth retrying.
 */
function isRateLimitError(error) {
    const status = error.status || error.httpStatusCode;
    const msg = error.message || '';
    return status === 429
        || msg.includes('quota') || msg.includes('Quota')
        || msg.includes('RATE_LIMIT') || msg.includes('RESOURCE_EXHAUSTED');
}

/**
 * Sleep helper.
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Stream study guide generation using Gemini 2.5 Flash.
 * Includes automatic retry with exponential backoff for rate-limit errors.
 *
 * @param {Object} params
 * @param {string} params.apiKey - Google AI API key
 * @param {string} params.mode - 'understand' | 'exam' | 'custom'
 * @param {string} params.topic - Topic/subject
 * @param {string} params.syllabus - Syllabus content
 * @param {string[]} params.materialTexts - Extracted texts from study materials
 * @param {string[]} params.questionPaperTexts - Extracted texts from question papers
 * @param {string} params.customPrompt - Custom instructions (custom mode)
 * @param {Array} params.images - Array of {base64, mimeType, label} from PDF pages with images
 * @param {function} params.onChunk - Callback with (chunk, fullText)
 * @param {AbortSignal} params.signal - For cancellation
 * @returns {Promise<string>} - Full generated text
 */
export async function streamGenerate({
    apiKey,
    mode,
    topic,
    syllabus,
    materialTexts = [],
    questionPaperTexts = [],
    customPrompt = '',
    images = [],
    onChunk,
    signal,
}) {
    const client = getClient(apiKey);
    const systemPrompt = getSystemPrompt(mode);
    const userMessage = buildUserMessage({
        mode,
        topic,
        syllabus,
        materialTexts,
        questionPaperTexts,
        customPrompt,
    });

    // Build multimodal parts: text first, then any page images from PDFs
    const parts = [{ text: userMessage }];

    if (images.length > 0) {
        parts.push({ text: `\n\n---\n## Visual Content\nThe following ${images.length} image(s) were extracted from your uploaded PDFs. Analyze diagrams, charts, tables, handwritten notes, and any visual content carefully. Incorporate their information into your study material.\n` });

        for (const img of images) {
            if (img.label) {
                parts.push({ text: `\n[Image: ${img.label}]` });
            }
            parts.push({
                inlineData: {
                    mimeType: img.mimeType,
                    data: img.base64,
                },
            });
        }
    }

    let fullText = '';
    let lastError = null;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        if (signal?.aborted) return fullText;

        // Exponential backoff: 0s, 15s, 30s, 60s
        if (attempt > 0) {
            const waitSec = attempt * 15;
            console.log(`Rate limited — retrying in ${waitSec}s (attempt ${attempt + 1}/${MAX_RETRIES + 1})`);
            if (onChunk) onChunk(`\n\n> ⏳ Rate limited — automatically retrying in ${waitSec} seconds (attempt ${attempt + 1}/${MAX_RETRIES + 1})...\n\n`, fullText + `\n\n> ⏳ Rate limited — automatically retrying in ${waitSec} seconds...\n\n`);
            await sleep(waitSec * 1000);
            if (signal?.aborted) return fullText;
            fullText = ''; // Reset for clean retry
        }

        try {
            const model = client.getGenerativeModel({
                model: MODEL,
                systemInstruction: systemPrompt,
                generationConfig: {
                    maxOutputTokens: MAX_OUTPUT_TOKENS,
                    temperature: 0.7,
                    topP: 0.95,
                },
            });

            const result = await model.generateContentStream({
                contents: [{ role: 'user', parts }],
            });

            for await (const chunk of result.stream) {
                if (signal?.aborted) {
                    return fullText;
                }
                const chunkText = chunk.text();
                if (chunkText) {
                    fullText += chunkText;
                    if (onChunk) onChunk(chunkText, fullText);
                }
            }

            return fullText;
        } catch (error) {
            if (signal?.aborted || error.name === 'AbortError') return fullText;
            lastError = error;

            // Only retry on rate-limit errors
            if (isRateLimitError(error) && attempt < MAX_RETRIES) {
                continue;
            }

            // Non-retryable errors — throw immediately
            console.error('Gemini API error:', { status: error.status, message: error.message, error });

            const status = error.status || error.httpStatusCode;
            const msg = error.message || '';

            if (status === 401 || status === 403) {
                throw new Error('Invalid API key. Please check your API key in Settings.');
            }
            if (isRateLimitError(error)) {
                throw new Error('Rate limit reached after multiple retries. Please wait a few minutes and try again.');
            }
            if (status === 413 || msg.includes('too long') || msg.includes('too large')) {
                throw new Error('Your input is too large. Try reducing your materials.');
            }
            if (status === 404 || msg.includes('not found')) {
                throw new Error(`Model "${MODEL}" not found. The SDK or model may need updating.`);
            }

            throw new Error(msg || 'Failed to generate content. Please try again.');
        }
    }

    // Should not reach here, but just in case
    throw lastError || new Error('Failed to generate content after multiple attempts.');
}

export async function validateApiKey(apiKey) {
    try {
        const client = getClient(apiKey);
        const model = client.getGenerativeModel({ model: MODEL });
        await model.generateContent({
            contents: [{ role: 'user', parts: [{ text: 'Hi' }] }],
            generationConfig: { maxOutputTokens: 5 },
        });
        return { valid: true };
    } catch (error) {
        return {
            valid: false,
            error: error.status === 401 || error.status === 403 ? 'Invalid API key' : error.message,
        };
    }
}
