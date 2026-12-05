/**
 * The first view of "Try it", kept under the header on a phone (`app.css`),
 * grows smaller as the reader scrolls on, by a little over a third (Marcel,
 * 2026-12-05: "bei scrollen sollte das Hauptbild sich verkleinern … 30 oder
 * 40% kleiner"), so the controls under it have room. It shrinks as fast as
 * the controls rise, the first of them staying just under it, and grows back
 * on the way up.
 *
 * A transform, not the box's height: a shorter box would move every control
 * under it while the reader scrolls, and the browser's scroll anchoring would
 * answer by scrolling back, the view growing again. The kit's `svgPoint` reads
 * the transform with the drawing (`getScreenCTM`), so a drag lands under the
 * finger at any size.
 *
 * Which views stick is `app.css`'s alone: they are found by their computed
 * position. From `md` up nothing sticks, and nothing here runs.
 */

import { useEffect, type RefObject } from "react";

/** How much smaller the view gets: 35 %, between Marcel's 30 and 40. */
export const SHRINK = 0.35;

/** `app.css`'s phone width, where the first view sticks. */
const PHONE = "(width < 48rem)";

/** Every box `app.css` may make sticky; whether it does is its computed
 *  position, so the rule's `:not()`s are read from there, not spelt twice. */
const CANDIDATES =
  ".sticky-view, :is(.side-views, .view-group) > :first-child, :is(.side-views, .view-group) > figure:first-child > :first-child";

/** A drawing that sticks is mostly an SVG, which has no `offsetHeight`. */
type View = HTMLElement | SVGElement;

interface StuckView {
  el: View;
  /** Its top within the part, as it would stand without sticking. */
  offset: number;
  height: number;
  /** Where it sticks: its `top`, under the header. */
  top: number;
}

/** The scale of a view that has stuck and been scrolled `past` pixels since. */
export function shrinkScale(past: number, height: number): number {
  if (height <= 0) return 1;
  const progress = Math.min(Math.max(past / (SHRINK * height), 0), 1);
  return 1 - SHRINK * progress;
}

export function useStickyShrink(part: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const current = part.current;
    if (!current || typeof window.matchMedia !== "function") return;
    const section: HTMLElement = current;
    const phone = window.matchMedia(PHONE);
    let views: StuckView[] = [];
    let frame = 0;

    const release = () => {
      for (const view of views) {
        view.el.style.transform = "";
        view.el.style.removeProperty("--view-w");
      }
      views = [];
    };

    // Where each view would stand without sticking: laid out static for the
    // measure and put back in the same frame, so nothing of it is painted.
    const measure = () => {
      release();
      if (!phone.matches) return;
      const found = [...section.querySelectorAll<View>(CANDIDATES)].filter(
        (el) => getComputedStyle(el).position === "sticky",
      );
      const tops = found.map((el) => parseFloat(getComputedStyle(el).top) || 0);
      const inline = found.map((el) => el.style.position);
      for (const el of found) el.style.position = "static";
      const base = section.getBoundingClientRect().top;
      // Its box, read with no transform on it (`release`): an SVG's height is
      // only there, and `offsetHeight` would be undefined, the scale NaN.
      // Its width places the covers beside it (`app.css`): copies of its box,
      // which shrink with it, one and two of its widths away.
      views = found.map((el, i) => {
        const box = el.getBoundingClientRect();
        el.style.setProperty("--view-w", `${box.width}px`);
        return { el, offset: box.top - base, height: box.height, top: tops[i] };
      });
      found.forEach((el, i) => (el.style.position = inline[i]));
      update();
    };

    function update() {
      frame = 0;
      // A page that swapped its view (a tab, a build that arrived) is measured anew.
      if (views.some((view) => !view.el.isConnected)) return measure();
      const base = section.getBoundingClientRect().top;
      for (const view of views) {
        const scale = shrinkScale(view.top - (base + view.offset), view.height);
        view.el.style.transform = scale < 1 ? `scale(${scale})` : "";
      }
    }

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    // The part's size changes as its build arrives, with the text size and
    // with the width; the views' places in it may have changed with it.
    const resize = typeof ResizeObserver === "function" ? new ResizeObserver(() => measure()) : null;
    resize?.observe(section);
    phone.addEventListener?.("change", measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    measure();
    return () => {
      window.removeEventListener("scroll", onScroll);
      phone.removeEventListener?.("change", measure);
      resize?.disconnect();
      if (frame) cancelAnimationFrame(frame);
      release();
    };
  }, [part]);
}
