## 2025-05-14 - Keyboard Accessibility and Scrolling Behavior
**Learning:** When implementing keyboard support for interactive elements (like custom buttons or dropzones), adding a `Space` key listener without `e.preventDefault()` can cause the page to scroll unexpectedly while the user is trying to interact.
**Action:** Always include `if (e.key === ' ') e.preventDefault();` in `onKeyDown` handlers for custom interactive elements to ensure a smooth, stable experience.

## 2025-05-14 - Modal-like Components and Escape Key
**Learning:** Side panels and modals often feel "stuck" or less accessible if they can only be closed by clicking a specific 'X' or backdrop. Users intuitively expect the `Escape` key to dismiss transient UI layers.
**Action:** Use a `useEffect` hook with a global `keydown` listener to handle the `Escape` key for all modal-like components (like `HistoryPanel`).
