/**
 * Shared mode configuration. Single source of truth so the landing,
 * input page, history, and output all agree on labels and copy.
 */

export const MODES = [
  {
    id: 'understand',
    label: 'Understand',
    tagline: 'One clean guide from everything',
    description:
      'Consolidate every note, slide, and chapter into a single structured study guide — explained clearly, organized once.',
    value: 'Synthesizes all materials into one coherent narrative.',
    nudge: 'Best when you want the full picture.',
  },
  {
    id: 'exam',
    label: 'Exam Prep',
    tagline: 'Built around your question papers',
    description:
      'Analyze your past papers and question banks to surface what is actually asked — then build exam-aligned material around it.',
    value: 'Prioritizes by exam frequency and weightage.',
    nudge: 'Best the week before an exam.',
  },
  {
    id: 'custom',
    label: 'Custom',
    tagline: 'You direct the output',
    description:
      'Give explicit instructions and Study Optimizer follows them precisely using your uploaded materials as context.',
    value: 'Flashcards, summaries, comparison tables — your call.',
    nudge: 'Best for a specific request.',
  },
];

export const MODE_MAP = MODES.reduce((acc, m) => {
  acc[m.id] = m;
  return acc;
}, {});

export function getMode(id) {
  return MODE_MAP[id] || MODES[0];
}
