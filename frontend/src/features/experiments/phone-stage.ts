/**
 * "Try it" on a phone as a stage: the first view kept under the header
 * (`app.css` makes it sticky), the card's row of buttons kept right under it,
 * and the card's other controls after them (Marcel, 2026-12-05: "Bedienelemente
 * immer unter die Abbildungen, Knopfzeile auch stehend", the row under the
 * view). As the reader scrolls on, the view shrinks from its top by 35 % at
 * most ("bei scrollen sollte das Hauptbild sich verkleinern … 30 oder 40%
 * kleiner"), as fast as the controls rise under it, and grows back on the way
 * up; the row follows its foot.
 *
 * The order. On a phone the cards lay their boxes flat (`app.css`), so the
 * part, or a card that keeps its own view (`SIDE.own`), is one column of
 * boxes. In the markup a card's buttons (its header) and its choices
 * (`SIDE.top`) come before its views: right beside them on a wide screen,
 * wrong above a view that sticks, where they were out of reach while it stuck
 * (on 77 of 85 exhibits; on 14 nothing stood under it). Their `order` puts
 * them after it: the view, the row of buttons, the view's caption, the
 * choices, then the rest as the markup has it. The markup's order is still
 * what a screen reader and the keyboard follow.
 *
 * A transform, not the box's height: a shorter box would move every control
 * under it while the reader scrolls, and the browser's scroll anchoring would
 * answer by scrolling back, the view growing again. The kit's `svgPoint` reads
 * the transform with the drawing (`getScreenCTM`), so a drag lands under the
 * finger at any size. The row is not scaled: its buttons keep their size.
 *
 * Which views stick is `app.css`'s alone: they are found by their computed
 * position. From `md` up nothing sticks, and nothing here runs.
 */

import { useLayoutEffect, type RefObject } from "react";

/** How much smaller the view gets: 35 %, between Marcel's 30 and 40. */
export const SHRINK = 0.35;

/** `app.css`'s phone width, where the first view sticks. */
const PHONE = "(width < 48rem)";

/** Every box `app.css` may make sticky; whether it does is its computed
 *  position, so the rule's `:not()`s are read from there, not spelt twice. */
const CANDIDATES =
  ".sticky-view, :is(.side-views, .view-group) > :first-child, :is(.side-views, .view-group) > figure:first-child > :first-child";

/** A card's row of buttons (`WidgetCard`) and its choices (`SIDE.top`, or a
 *  page's own box of them marked `side-top`, as the coil's). */
const ROW = ".widget-actions";
const CHOICES = ".side-top";

/** A drawing that sticks is mostly an SVG, which has no `offsetHeight`. */
type Box = HTMLElement | SVGElement;

interface Stage {
  view: Box;
  /** Its top within the part, as it would stand without sticking. */
  offset: number;
  height: number;
  /** Where it sticks: its `top`, under the header. */
  top: number;
  /** The card's row of buttons, kept under it, and the room between them. */
  row: HTMLElement | null;
  gap: number;
}

/** The scale of a view that has stuck and been scrolled `past` pixels since. */
export function shrinkScale(past: number, height: number): number {
  if (height <= 0) return 1;
  const progress = Math.min(Math.max(past / (SHRINK * height), 0), 1);
  return 1 - SHRINK * progress;
}

const flat = (el: Element) => getComputedStyle(el).display === "contents";

/** The boxes `column` lays out, in the markup's order: its children, and the
 *  children of any child laid flat (`display: contents`), all the way down. */
export function laidOut(column: Element): Element[] {
  return [...column.children].flatMap((child) => (flat(child) ? laidOut(child) : [child]));
}

/** The box whose column `el` stands in: its first ancestor not laid flat. */
function columnOf(el: Element): Element | null {
  let at = el.parentElement;
  while (at && flat(at)) at = at.parentElement;
  return at;
}

/**
 * `boxes` in the order a phone shows them: all before the view as they were,
 * then the view, its card's `row` of buttons, the rest of the view's figure
 * (its caption), the card's `choices`, and all else as the markup has it.
 */
export function stageOrder(
  boxes: readonly Element[],
  view: Element,
  row: Element | null,
  choices: Element | null,
): Element[] {
  const at = boxes.indexOf(view);
  if (at < 0) return [...boxes];
  const figure = view.parentElement?.tagName.toLowerCase() === "figure" ? view.parentElement : null;
  const caption = figure ? boxes.filter((box) => box !== view && figure.contains(box)) : [];
  const ahead = [...(row && boxes.includes(row) ? [row] : []), ...caption];
  const after = choices && boxes.includes(choices) ? [choices] : [];
  const moved = new Set<Element>([view, ...ahead, ...after]);
  const rest = (from: number, to?: number) => boxes.slice(from, to).filter((box) => !moved.has(box));
  return [...rest(0, at), view, ...ahead, ...after, ...rest(at + 1)];
}

export function usePhoneStage(part: RefObject<HTMLElement | null>) {
  // Before the first paint: the order moves boxes, and a page that came with
  // its build would show them in the markup's order for a frame.
  useLayoutEffect(() => {
    const current = part.current;
    if (!current || typeof window.matchMedia !== "function") return;
    const section: HTMLElement = current;
    const phone = window.matchMedia(PHONE);
    let stages: Stage[] = [];
    let ordered: Box[] = [];
    let frame = 0;

    const release = () => {
      for (const { view, row } of stages) {
        view.style.transform = "";
        view.style.removeProperty("--view-w");
        row?.removeAttribute("data-stage-row");
        row?.style.removeProperty("top");
      }
      for (const box of ordered) box.style.order = "";
      stages = [];
      ordered = [];
    };

    const measure = () => {
      release();
      if (!phone.matches) return;
      const views = [...section.querySelectorAll<Box>(CANDIDATES)].filter(
        (el) => getComputedStyle(el).position === "sticky",
      );
      // The order first: it moves the boxes the measure below reads.
      const columns = new Map<Element, Element[]>();
      const rows = views.map((view) => {
        const column = columnOf(view);
        if (!column) return null;
        const boxes = columns.get(column) ?? laidOut(column);
        const row = view.closest(".widget-card")?.querySelector<HTMLElement>(ROW) ?? null;
        const choices = (view.closest(".side-grid") ?? view.closest(".widget-card"))?.querySelector(CHOICES) ?? null;
        columns.set(column, stageOrder(boxes, view, row, choices));
        return row && boxes.includes(row) ? row : null;
      });
      for (const boxes of columns.values()) {
        boxes.forEach((box, i) => {
          (box as Box).style.order = String(i);
          ordered.push(box as Box);
        });
      }
      for (const row of rows) row?.setAttribute("data-stage-row", "");

      // Where each view would stand without sticking: laid out static for the
      // measure and put back in the same frame, so nothing of it is painted.
      // Its box, read with no transform on it (`release`): an SVG's height is
      // only there, and `offsetHeight` would be undefined, the scale NaN. Its
      // width places the covers beside it (`app.css`): copies of its box,
      // which shrink with it, one and two of its widths away.
      const tops = views.map((el) => parseFloat(getComputedStyle(el).top) || 0);
      const inline = views.map((el) => el.style.position);
      for (const el of views) el.style.position = "static";
      const base = section.getBoundingClientRect().top;
      stages = views.map((view, i) => {
        const box = view.getBoundingClientRect();
        view.style.setProperty("--view-w", `${box.width}px`);
        const column = columnOf(view);
        const gap = column ? parseFloat(getComputedStyle(column).rowGap) || 0 : 0;
        return { view, offset: box.top - base, height: box.height, top: tops[i], row: rows[i], gap };
      });
      views.forEach((el, i) => (el.style.position = inline[i]));
      update();
    };

    function update() {
      frame = 0;
      // A page that swapped its view (a tab, a build that arrived) is measured anew.
      if (stages.some(({ view }) => !view.isConnected)) return measure();
      const base = section.getBoundingClientRect().top;
      for (const { view, offset, height, top, row, gap } of stages) {
        const scale = shrinkScale(top - (base + offset), height);
        view.style.transform = scale < 1 ? `scale(${scale})` : "";
        // The row sticks at the view's foot as it is drawn, shrunk or not.
        row?.style.setProperty("top", `${top + height * scale + gap}px`);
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
