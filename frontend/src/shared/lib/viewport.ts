/**
 * The window's height as CSS's `100svh` gives it: the visible height with the
 * browser's bars shown. A phone's browser hides its bar as one scrolls down
 * and shows it again on the way up, and `window.innerHeight` follows it (each
 * time with a `resize`); a size worked out from it grew and shrank with every
 * scroll (Marcel, 2026-12-17: "Das führt zu unschönem resizing"). The small
 * viewport stays put, as the drawings' `svh` caps do (`stage.ts`).
 *
 * Measured on a hidden probe of `100svh`, made once and left in the page: CSS
 * has no other way to say the number. Where the probe has no layout (jsdom) or
 * the browser knows no `svh` (before 2022), it answers `innerHeight`.
 */

let probe: HTMLDivElement | null = null;

export function smallViewportHeight(): number {
  if (typeof document === "undefined") return 0;
  if (!probe || !probe.isConnected) {
    probe = document.createElement("div");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none";
    document.body.appendChild(probe);
  }
  return probe.getBoundingClientRect().height || window.innerHeight;
}
