// Shared geometry keeps close controls independent of font metrics.
export const closeIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';

export function syncIcon(state = 'idle') {
  const mark = state === 'success' ? '<path d="m8.5 12 2.3 2.3 4.7-4.6"/>' :
    state === 'pending' ? '<path d="M12 8.5v4"/><circle cx="12" cy="16" r=".65" fill="currentColor" stroke="none"/>' : '';
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="sync-arrows"><path d="M4 8a9 9 0 0 1 16.4 1M4 8V3.5M4 8h4.5M20 16a9 9 0 0 1-16.4-1M20 16v4.5M20 16h-4.5"/></g>${mark}</svg>`;
}
