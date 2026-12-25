/** Test-only instrumentation: the DOM data-* mirrors the browser tests read and the window.__psDebug
 *  overrides they drive. It is off in production — a page only pays for it when a harness sets
 *  window.__psDebugOn = true before the bundle loads (the way the UI tests do). */
export const DEBUG=typeof window!=='undefined'&&(window as any).__psDebugOn===true;
/** The live debug override object, or null when instrumentation is off. */
export const dbg=():any=>DEBUG?((window as any).__psDebug||null):null;
