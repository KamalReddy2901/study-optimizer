/**
 * Session history — persists generated outputs to localStorage.
 * Each entry: { id, mode, topic, output, createdAt }
 */

const STORAGE_KEY = 'study_optimizer_history';
const MAX_ENTRIES = 20;

function loadAll() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

function saveAll(entries) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch (e) {
        console.warn('Failed to save history:', e);
    }
}

export function getHistory() {
    return loadAll().sort((a, b) => b.createdAt - a.createdAt);
}

export function addToHistory({ mode, topic, output }) {
    const entries = loadAll();
    const entry = {
        id: crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        mode,
        topic: topic || 'Untitled',
        output,
        createdAt: Date.now(),
        wordCount: output.split(/\s+/).filter(Boolean).length,
    };
    entries.unshift(entry);
    // Keep only the most recent entries
    saveAll(entries.slice(0, MAX_ENTRIES));
    return entry;
}

export function getHistoryEntry(id) {
    return loadAll().find((e) => e.id === id) || null;
}

export function deleteHistoryEntry(id) {
    const entries = loadAll().filter((e) => e.id !== id);
    saveAll(entries);
    return entries;
}

export function clearHistory() {
    localStorage.removeItem(STORAGE_KEY);
}
