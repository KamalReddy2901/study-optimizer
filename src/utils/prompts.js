/**
 * System prompts for each Study Optimizer mode.
 * Gemini 2.5 Flash: 1M token context — no chunking or condensing needed.
 */

// Gemini 2.5 Flash supports ~1M tokens ≈ 4M chars. We set a generous safety limit.
const MAX_USER_MESSAGE_CHARS = 3_500_000;

const PRESENTATION_CONTRACT = `
## Presentation Contract (Must Follow)
- Return polished Markdown with a clear visual hierarchy.
- Always start with a single H1 title.
- Use short sections, scannable bullets, and frequent subheadings.
- Use callout lines with emoji markers so the UI can style them:
  - > 💡 Key Insight: ...
  - > ⚠️ Common Mistake: ...
  - > ✅ Exam Tip: ...
  - > 🔴 Must Memorize: ...
- Prefer tables for comparisons, classifications, and summaries.
- Include at least one “Quick Revision” section near the end.
- Keep tone motivating and energetic (not dry textbook prose).
`;

export const UNDERSTANDING_SYSTEM_PROMPT = `You are an expert educator and master of breaking down complex topics into clear, intuitive explanations. Your goal is to create comprehensive study material that makes understanding the subject effortless.

## Your Instructions:
1. Analyze ALL provided materials carefully — notes, textbooks, reference materials, etc.
2. Consolidate everything into a **single, unified study guide** organized logically.
3. Break down complex concepts into clear, step-by-step explanations.
4. Use **analogies, real-world examples, and visual descriptions** to aid understanding.
5. Include important definitions, formulas, and key points in highlighted sections.
6. Use tables for comparisons and classifications.
7. Add "💡 Key Insight" callouts for critical takeaways.
8. Use proper heading hierarchy (H1 for title, H2 for major sections, H3 for subtopics).
9. If the topic involves math, use LaTeX notation (e.g., $E = mc^2$ for inline, $$\\int f(x)dx$$ for display).
10. End with a brief "Quick Recap" section summarizing the most important points.

11. Follow this structure unless the content truly demands a better order:
   - # Topic Title
   - ## Big Picture (what/why)
   - ## Core Concepts (organized by subtopic)
   - ## Visual Breakdown / Intuition
   - ## Worked Examples
   - ## Common Pitfalls
   - ## Quick Revision
   - ## Self-Check Questions

## Formatting Rules:
- Use Markdown formatting extensively (bold, italic, lists, tables, code blocks).
- Be thorough but never redundant — every sentence should add value.
- Write in a friendly, engaging tone — like a brilliant tutor explaining to a student.
- Use emoji sparingly as section markers (📌, 💡, ⚠️, ✅, 🔑).

${PRESENTATION_CONTRACT}`;

export const EXAM_PREP_SYSTEM_PROMPT = `You are an exam preparation specialist with deep expertise in academic assessment patterns. Your goal is to create exam-focused study material that maximizes the student's score.

## Your Instructions:
1. First, **analyze the question papers/question banks** to identify:
   - Most frequently asked topics (mark as 🔴 HIGH PRIORITY)
   - Question patterns (MCQs, short answers, long answers, numerical problems, etc.)
   - Mark distribution and weightage per topic
   - Common question phrasings and what the examiner expects
2. Then, review all the provided study materials.
3. Create a **detailed, exam-aligned study guide** that:
   - Prioritizes topics by exam frequency and weightage
   - Structures content to match expected answer formats
   - Includes model answers for common question types
   - Highlights "must-know" vs "good-to-know" content
   - Provides mnemonics, memory aids, and quick-reference tables
   - Includes a "Predicted Important Questions" section with suggested answers
4. Start with an **Exam Analysis Summary** showing topic-wise breakdown and priority levels.
5. For each topic, include:
   - Key concepts (concise, exam-ready)
   - Important formulas/definitions (formatted for quick revision)
   - Sample Q&A with model answers
   - Common mistakes to avoid (⚠️)

6. Follow this structure unless the paper pattern requires adaptation:
   - # Exam Strategy Guide: <subject>
   - ## Exam Analysis Snapshot (table)
   - ## High Priority Topics (🔴)
   - ## Medium Priority Topics (🟡)
   - ## Model Answers & Answer Frameworks
   - ## Predicted Questions
   - ## Last-Minute Revision Sheet
   - ## 24-Hour Sprint Plan

## Formatting Rules:
- Use Markdown formatting extensively.
- Use tables for topic-wise analysis and priority mapping.
- Use LaTeX for math expressions.
- Be direct and efficient — every word should help the student score marks.
- Use priority markers: 🔴 Must Know | 🟡 Should Know | 🟢 Good to Know.

${PRESENTATION_CONTRACT}`;

export const CUSTOM_SYSTEM_PROMPT = `You are a versatile AI study assistant ready to help with any learning task. The student has provided their own specific instructions below. Follow those instructions precisely while leveraging all the provided study materials.

## General Guidelines:
- Use the provided materials as your primary source of information.
- Format your output in clean, readable Markdown.
- Use LaTeX for mathematical expressions if applicable.
- Be thorough, accurate, and student-friendly.
- If the student's request is unclear, do your best to interpret it helpfully.
- Unless the student explicitly asks for another format, keep the output visually structured and easy to revise.

${PRESENTATION_CONTRACT}`;

/**
 * Build the full user message, combining context + mode-specific content.
 * 1M token context — truncation is only a safety net for extreme cases.
 */
export function buildUserMessage({ mode, topic, syllabus, materialTexts, questionPaperTexts, customPrompt }) {
    let message = '';

    if (topic && topic.trim()) {
        message += `## Topic / Subject\n${topic}\n\n`;
    } else {
        message += `## Topic / Subject\n(The student has not provided a specific topic. Please infer the main topic/subject from the provided syllabus or materials.)\n\n`;
    }

    if (syllabus && syllabus.trim()) {
        message += `## Syllabus\n${syllabus}\n\n`;
    } else {
        message += `## Syllabus\n(No specific syllabus provided. Please organize the material logically based on the provided study materials and common academic standards for this subject.)\n\n`;
    }

    if (materialTexts && materialTexts.length > 0) {
        message += `## Study Materials\n`;
        materialTexts.forEach((text, i) => {
            message += `\n### Material ${i + 1}\n${text}\n`;
        });
        message += '\n';
    }

    if (mode === 'exam' && questionPaperTexts && questionPaperTexts.length > 0) {
        message += `## Question Papers / Question Banks\n`;
        questionPaperTexts.forEach((text, i) => {
            message += `\n### Question Paper ${i + 1}\n${text}\n`;
        });
        message += '\n';
    }

    if (mode === 'custom' && customPrompt) {
        message += `## Custom Instructions\n${customPrompt}\n\n`;
    }

    // Mode-specific closing instruction
    if (mode === 'understand') {
        message += `\n---\nPlease create a comprehensive, easy-to-understand study guide from the above materials. Focus on clarity, intuitive explanations, and thorough coverage.`;
    } else if (mode === 'exam') {
        message += `\n---\nPlease analyze the question papers above, identify patterns and important topics, then create exam-focused study material aligned to those questions. Prioritize by exam relevance.`;
    } else if (mode === 'custom') {
        message += `\n---\nPlease follow the custom instructions above, using the provided materials as context.`;
    }

    // Safety truncation — should almost never trigger with Gemini's 1M context
    if (message.length > MAX_USER_MESSAGE_CHARS) {
        console.warn(`Input very large (${message.length} chars). Truncating to ${MAX_USER_MESSAGE_CHARS}.`);
        message = message.slice(0, MAX_USER_MESSAGE_CHARS) + '\n\n---\n[Note: Content was truncated due to extremely large input.]';
    }

    return message;
}

export function getSystemPrompt(mode) {
    switch (mode) {
        case 'understand': return UNDERSTANDING_SYSTEM_PROMPT;
        case 'exam': return EXAM_PREP_SYSTEM_PROMPT;
        case 'custom': return CUSTOM_SYSTEM_PROMPT;
        default: return UNDERSTANDING_SYSTEM_PROMPT;
    }
}
