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
 *
 * **The next picture docks beside it** (Marcel, 2026-12-08: "beim scrollen
 * erst das obere oben antreffen und beim weiterbringen das weitere Bild
 * daneben"). As the part's next drawing rises to the stuck view's row of
 * buttons, it moves up into the stage beside the view, and the view moves
 * over to make room; on the way back it goes back to its place. One picture,
 * the first after the view; a chart does not dock, as its axes and labels
 * need the width. The view keeps the size it shrank to and only moves aside
 * (Marcel: "erst zentriert und falls ein zweites kommt wird es nach links
 * geschoben, damit das zweite daneben passt"), and the picture takes the room
 * left beside it, fitted to that room and not to the view's scale ("muss
 * nicht unbedingt masshaltig sein"). Only a view so wide that the picture
 * would get less than {@link DOCK_LEAST} of the width gives up the rest.
 * The picture sticks where it docks, so the browser holds it there while the
 * page scrolls on, and only its scale and its place within the stage come
 * from here: a picture held by a script lags a frame behind the finger.
 * Its place in the column stays where it was, empty while it is docked, so
 * nothing under it moves.
 *
 * Each picture's caption goes with it (Marcel: "Bildunterschrift sollte auch
 * mitwandern"): side by side and smaller, the two need their names, "from
 * above", "from the end of the row". A caption keeps its text's size and wraps
 * to its picture's width under it; its place in the column keeps its height.
 * At the part's foot the stage leaves as one, the two pictures, their
 * captions, the row and the cover together: each box sticks only within the
 * part, by its own height, and the docked picture had stayed behind while the
 * view left ("Es sollten beide verschwinden").
 */

import { useLayoutEffect, type RefObject } from "react";
import { smallViewportHeight } from "@/shared/lib/viewport";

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

/** The least share of the stage's width a docked picture gets: a tall one
 *  beside a wide strip would otherwise shrink to a sliver. */
export const DOCK_LEAST = 0.3;

/** The docked pair's height at most, as a share of the screen's: a stuck
 *  view's own at its smallest, `app.css`'s 40 % less {@link SHRINK}. */
export const DOCK_MAX = 0.4 * (1 - SHRINK);

/** A drawing big enough to be a picture of the exhibit; an icon, a knob or a
 *  slider's track is not one. */
const PICTURE = { width: 150, height: 80 };

/** Between a docked picture and its caption: a figure's `space-y-1`. */
const CAPTION_GAP = 4;

/** A caption in the stage is two lines at most, the rest cut off: it names
 *  the picture there, and a legend (the window's run to eleven lines beside
 *  a picture 120 pixels wide) made the stage 355 pixels tall. Its first
 *  words name it: "Das Becken im Schnitt, …". */
const CAPTION_CLAMP = {
  display: "-webkit-box",
  "-webkit-box-orient": "vertical",
  "-webkit-line-clamp": "2",
  overflow: "hidden",
};

/** A box within another, or on the screen, in pixels. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The stage with a picture docked: its height, and where the view's picture
 *  and the docked one stand, from the column's left and the stage's top. */
export interface DockLayout {
  height: number;
  first: Rect;
  second: Rect;
}

/**
 * The view's picture, `width1` × `height1` as it shrank, and beside it the
 * next one, `second` wide for every pixel of its height, in `width` with
 * `gap` between them. The view keeps its size and stands at the stage's top,
 * unless the room left would be less than {@link DOCK_LEAST} of the width: then
 * it is made narrower, to the rest. The next picture fills the room left, as
 * tall as that allows up to `maxHeight`, level with the view's middle if it is
 * the lower of the two. The pair stands in the middle of the width.
 */
export function dockLayout(
  width1: number,
  height1: number,
  second: number,
  width: number,
  gap: number,
  maxHeight: number,
): DockLayout {
  const room = Math.max(width - gap, 0);
  const w1 = Math.min(width1, (1 - DOCK_LEAST) * room);
  const h1 = (height1 * w1) / width1;
  let w2 = room - w1;
  let h2 = w2 / second;
  if (h2 > maxHeight) [h2, w2] = [maxHeight, maxHeight * second];
  const left = (width - (w1 + gap + w2)) / 2;
  return {
    height: Math.max(h1, h2),
    first: { x: left, y: 0, w: w1, h: h1 },
    second: { x: left + w1 + gap, y: Math.max(0, (h1 - h2) / 2), w: w2, h: h2 },
  };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpRect = (a: Rect, b: Rect, t: number): Rect => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  w: lerp(a.w, b.w, t),
  h: lerp(a.h, b.h, t),
});

/** The transform, from the box's top left, that draws `inner` (a rect within
 *  the box, which stands at `left`, `top` on the screen) at `target`. */
function toRect(inner: Rect, left: number, top: number, target: Rect): string {
  const k = target.w / inner.w;
  return `translate(${target.x - left - k * inner.x}px, ${target.y - top - k * inner.y}px) scale(${k})`;
}

/** The drawings of `root` that are pictures: an SVG or a canvas big enough,
 *  not a chart's, not within a control, and not within another. */
function picturesIn(root: Element): Box[] {
  const all = [...root.querySelectorAll<Box>("svg, canvas")].filter((el) => {
    if (el.closest(".recharts-wrapper, button, [role=slider], [role=radiogroup], [data-no-dock]")) return false;
    const box = el.getBoundingClientRect();
    return box.width >= PICTURE.width && box.height >= PICTURE.height;
  });
  return all.filter((el) => !all.some((other) => other !== el && other.contains(el)));
}

/**
 * Where a drawing stands within `box` (a box that holds it, or its own): its
 * whole box, not the picture letterboxed in it. A drawing's frame and ground
 * are its box's (`VIEW_FRAME`), so a picture fitted alone left the rest of
 * its frame beside it, over the other picture and past the screen's edge;
 * and some draw past their view box, their labels too.
 */
function pictureRect(el: Box, box: DOMRect): Rect {
  const own = el.getBoundingClientRect();
  return { x: own.left - box.left, y: own.top - box.top, w: own.width, h: own.height };
}

/** A picture's caption, which goes into the stage with it. */
interface Caption {
  el: HTMLElement;
  /** Its top within the part, unstuck, and its left within the part at its
   *  picture's width. */
  offset: number;
  left: number;
  /** Its height as it stands in the column, its margin below, and its height
   *  wrapped to the picture's width in the stage. */
  height: number;
  below: number;
  narrow: number;
  /** That width, and where it sticks: where it stands when its picture has docked. */
  width: number;
  stick: number;
}

interface Dock {
  /** The box in the column that holds the picture, sticky where it docks. */
  box: Box;
  /** Its top within the part, and its left within the column, unstuck; its
   *  height and its margin below, which the part's foot pushes up. */
  offset: number;
  left: number;
  height: number;
  below: number;
  /** The docked picture within that box, and whether the box holds more. */
  picture: Rect;
  clip: string | null;
  /** The view's own picture within its box, and its box's left and width. */
  first: Rect;
  viewLeft: number;
  viewWidth: number;
  layout: DockLayout;
  /** The view's caption and the docked picture's, and the stage's height
   *  with them. */
  captions: { first: Caption | null; second: Caption | null };
  stage: number;
}

interface Stage {
  view: Box;
  /** Its top within the part, as it would stand without sticking. */
  offset: number;
  height: number;
  /** Where it sticks: its `top`, under the header. */
  top: number;
  /** The card's row of buttons, kept under it, and the room between them. */
  row: HTMLElement | null;
  rowHeight: number;
  gap: number;
  /** The next picture, which docks beside the view, if the part has one. */
  dock: Dock | null;
  /** How far down the part the view's box may go, from the part's top: the
   *  foot of the box it sticks in (its content, less the view's margin). The
   *  part itself, or a card that keeps its own view (`SIDE.own`), whose foot
   *  comes before the part's. */
  foot: number;
}

/** How far a picture has docked, 0 to 1: from when its top (unstuck) rises
 *  past `start`, under the row, to when it reaches `top`, where it sticks. */
export function dockProgress(pictureTop: number, start: number, top: number): number {
  if (start <= top) return pictureTop <= top ? 1 : 0;
  return Math.min(Math.max((start - pictureTop) / (start - top), 0), 1);
}

/** The caption of `figure`, if it is a figure and has one. */
function captionOf(figure: Element | null | undefined): HTMLElement | null {
  if (figure?.tagName.toLowerCase() !== "figure") return null;
  return (
    [...figure.children].find((child): child is HTMLElement => child.tagName.toLowerCase() === "figcaption") ?? null
  );
}

/** What placing a caption in the stage sets on it, and takes off again. */
const CAPTION_STYLES = [
  "position",
  "top",
  "z-index",
  "width",
  "margin-bottom",
  "transform",
  "opacity",
  ...Object.keys(CAPTION_CLAMP),
];

function unplace(caption: Caption | null) {
  for (const name of CAPTION_STYLES) caption?.el.style.removeProperty(name);
}

/** The nearest ancestor of `el` as wide as the window, short of the body. */
function acrossWindow(el: Element): HTMLElement | null {
  for (let at = el.parentElement; at && at !== document.body; at = at.parentElement) {
    const box = at.getBoundingClientRect();
    if (box.left <= 0.5 && box.right >= window.innerWidth - 0.5) return at;
  }
  return null;
}

/** The first picture after `view` in the column `boxes` lay out (in the
 *  markup's order), not in the card's `row` or `choices`, and the box it is in. */
function nextPicture(
  section: Element,
  boxes: readonly Element[],
  view: Box,
  skip: readonly (Element | null)[],
): { picture: Box; box: Element } | null {
  const at = boxes.indexOf(view);
  if (at < 0) return null;
  for (const picture of picturesIn(section)) {
    if (view.contains(picture)) continue;
    const box = boxes.find((b) => b.contains(picture));
    if (!box || boxes.indexOf(box) <= at || skip.some((s) => s?.contains(picture))) continue;
    return { picture, box };
  }
  return null;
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

/** What the stage keeps from a measure to the frames after it. */
interface PhoneState {
  section: HTMLElement;
  phone: MediaQueryList;
  stages: Stage[];
  ordered: Box[];
  /** What docking changed besides the order and the transforms: a figure
   *  laid flat round the docked picture, its caption drawn up to it, the
   *  docked box's own styles, all given back by `releaseStage`. */
  undo: (() => void)[];
  /** The frame asked for after a scroll, 0 while none is. */
  frame: number;
}

/** The picture that docks, the box of the column it moves in, and its caption. */
interface Docked {
  picture: Box;
  box: Box;
  caption: HTMLElement | null;
}

/** A sticking view's card: its row of buttons and its choices. */
interface Card {
  row: HTMLElement | null;
  choices: Element | null;
}

export function usePhoneStage(part: RefObject<HTMLElement | null>) {
  // Before the first paint: the order moves boxes, and a page that came with
  // its build would show them in the markup's order for a frame.
  useLayoutEffect(() => {
    const current = part.current;
    if (!current || typeof window.matchMedia !== "function") return;
    const s: PhoneState = {
      section: current,
      phone: window.matchMedia(PHONE),
      stages: [],
      ordered: [],
      undo: [],
      frame: 0,
    };
    const measure = () => measureStage(s);
    const onScroll = () => {
      if (!s.frame) s.frame = requestAnimationFrame(() => drawStage(s));
    };
    // The part's size changes as its build arrives, with the text size and
    // with the width; the views' places in it may have changed with it.
    const resize = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    resize?.observe(s.section);
    s.phone.addEventListener?.("change", measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    measure();
    return () => {
      window.removeEventListener("scroll", onScroll);
      s.phone.removeEventListener?.("change", measure);
      resize?.disconnect();
      if (s.frame) cancelAnimationFrame(s.frame);
      releaseStage(s);
    };
  }, [part]);
}

/** Sets inline styles on `el`, and what they were on `s.undo`. */
function setStyles(s: PhoneState, el: Box, styles: Record<string, string>) {
  const before = Object.keys(styles).map((name) => [name, el.style.getPropertyValue(name)] as const);
  for (const [name, value] of Object.entries(styles)) el.style.setProperty(name, value);
  s.undo.push(() => before.forEach(([name, value]) => el.style.setProperty(name, value)));
}

/** Gives back all a measure and its frames set: transforms, order, docking. */
function releaseStage(s: PhoneState) {
  for (const { view, row, dock } of s.stages) {
    view.style.transform = "";
    view.style.removeProperty("--view-w");
    view.style.removeProperty("transform-origin");
    view.style.removeProperty("box-shadow");
    row?.removeAttribute("data-stage-row");
    row?.style.removeProperty("top");
    if (dock) {
      dock.box.style.transform = "";
      dock.box.style.removeProperty("transform-origin");
      dock.box.style.removeProperty("clip-path");
      unplace(dock.captions.first);
      unplace(dock.captions.second);
    }
  }
  s.section.style.removeProperty("--dock-h");
  s.section.style.removeProperty("--dock-shift");
  s.section.removeAttribute("data-docking");
  for (const box of s.ordered) box.style.order = "";
  for (const step of s.undo.reverse()) step();
  s.stages = [];
  s.ordered = [];
  s.undo = [];
}

/** The part measured anew, on a phone: the views that stick, the picture
 *  that docks, the order, where each view stands; then the frame drawn. */
function measureStage(s: PhoneState) {
  releaseStage(s);
  if (!s.phone.matches) return;
  const views = [...s.section.querySelectorAll<Box>(CANDIDATES)].filter(
    (el) => getComputedStyle(el).position === "sticky",
  );
  const cards = views.map(cardOf);
  // Only in a part that is the column itself (not a card with its own view,
  // `SIDE.own`), and beside its first view.
  const first = views[0] && columnOf(views[0]) === s.section ? views[0] : null;
  const docked = first ? dockable(s, first, cards[0]) : null;
  const rows = orderBoxes(s, views, cards);
  s.stages = measureViews(s, views, rows, first, docked);
  drawStage(s);
}

function cardOf(view: Box): Card {
  return {
    row: view.closest(".widget-card")?.querySelector<HTMLElement>(ROW) ?? null,
    choices: (view.closest(".side-grid") ?? view.closest(".widget-card"))?.querySelector(CHOICES) ?? null,
  };
}

/** The picture to dock, before the order: a figure round it is laid flat
 *  here, so the picture is a box of the column of its own and its caption
 *  and its text stay in the column when it docks, and the order must count
 *  their boxes. */
function dockable(s: PhoneState, first: Box, card: Card): Docked | null {
  const found = nextPicture(s.section, laidOut(s.section), first, [card.row, card.choices]);
  if (!found) return null;
  let box = found.box;
  let caption: HTMLElement | null = null;
  if (box.tagName.toLowerCase() === "figure") {
    const inner = [...box.children].find((child) => child.contains(found.picture));
    if (inner) {
      setStyles(s, box as Box, { display: "contents" });
      caption = captionOf(box);
      if (caption && caption === inner.nextElementSibling) setStyles(s, caption, { "margin-top": "-0.75rem" });
      box = inner;
    }
  }
  return { picture: found.picture, box: box as Box, caption };
}

/** The order first: it moves the boxes the measure reads. Returns each
 *  view's row of buttons, where its column holds it, marked as the stage's. */
function orderBoxes(s: PhoneState, views: Box[], cards: Card[]): (HTMLElement | null)[] {
  const columns = new Map<Element, Element[]>();
  const rows = views.map((view, i) => {
    const column = columnOf(view);
    if (!column) return null;
    const boxes = columns.get(column) ?? laidOut(column);
    const { row, choices } = cards[i];
    columns.set(column, stageOrder(boxes, view, row, choices));
    return row && boxes.includes(row) ? row : null;
  });
  for (const boxes of columns.values()) {
    boxes.forEach((box, i) => {
      (box as Box).style.order = String(i);
      s.ordered.push(box as Box);
    });
  }
  for (const row of rows) row?.setAttribute("data-stage-row", "");
  return rows;
}

/**
 * Where each view would stand without sticking: laid out static for the
 * measure and put back in the same frame, so nothing of it is painted.
 * Its box, read with no transform on it (`releaseStage`): an SVG's height is
 * only there, and `offsetHeight` would be undefined, the scale NaN. Its
 * width places the covers beside it (`app.css`): copies of its box,
 * which shrink with it, one and two of its widths away.
 */
function measureViews(
  s: PhoneState,
  views: Box[],
  rows: (HTMLElement | null)[],
  first: Box | null,
  docked: Docked | null,
): Stage[] {
  const tops = views.map((el) => parseFloat(getComputedStyle(el).top) || 0);
  const inline = views.map((el) => el.style.position);
  for (const el of views) el.style.position = "static";
  const part = s.section.getBoundingClientRect();
  const stages = views.map((view, i) => {
    const box = view.getBoundingClientRect();
    view.style.setProperty("--view-w", `${box.width}px`);
    const column = columnOf(view);
    const gap = column ? parseFloat(getComputedStyle(column).rowGap) || 0 : 0;
    const row = rows[i];
    return {
      view,
      foot: footOf(view) - part.top,
      offset: box.top - part.top,
      height: box.height,
      top: tops[i],
      row,
      rowHeight: row?.getBoundingClientRect().height ?? 0,
      gap,
      dock: view === first && docked ? dockOf(s, view, box, docked, part, tops[i]) : null,
    };
  });
  views.forEach((el, i) => (el.style.position = inline[i]));
  return stages;
}

/** The bottom of the box `view` sticks in, as far as its margin box may go:
 *  the content edge of its nearest ancestor that makes a box (a card laid
 *  flat, `display: contents`, makes none), less the view's own margin below.
 *  On /contact each card keeps its view, and the part's foot, taken for
 *  every view, came after the card's: the picture left its card 16 px before
 *  its row of buttons (the gap under it grew from 16 to 32 px; measured at
 *  390 px, 2026-12-15, and 16 px throughout since). */
function footOf(view: Box): number {
  let holder = view.parentElement;
  while (holder && getComputedStyle(holder).display === "contents") holder = holder.parentElement;
  if (!holder) return view.getBoundingClientRect().bottom;
  const style = getComputedStyle(holder);
  const content =
    holder.getBoundingClientRect().bottom -
    (parseFloat(style.borderBottomWidth) || 0) -
    (parseFloat(style.paddingBottom) || 0);
  return content - (parseFloat(getComputedStyle(view).marginBottom) || 0);
}

/** The docked picture's measure, and its box made sticky where it docks:
 *  its picture's top at the view's `top`. */
function dockOf(s: PhoneState, view: Box, viewBox: DOMRect, docked: Docked, part: DOMRect, top: number): Dock | null {
  const box = docked.box.getBoundingClientRect();
  const picture = pictureRect(docked.picture, box);
  const own = view instanceof SVGSVGElement || view instanceof HTMLCanvasElement ? view : picturesIn(view)[0];
  const first = own ? pictureRect(own, viewBox) : null;
  if (!first || first.w <= 0 || first.h <= 0 || picture.w <= 0 || picture.h <= 0) return null;
  const whole = Math.abs(picture.w - box.width) < 1 && Math.abs(picture.h - box.height) < 1;
  // Above the row of buttons, which it passes on its way up into the stage.
  setStyles(s, docked.box, { position: "sticky", top: `${top - picture.y}px`, "z-index": "12" });
  // A box cut down to its picture still counts whole, cut part and all, for
  // the page's width in WebKit: the page scrolled sideways on 3 exhibits in
  // Safari's engine while docked, not in Chromium's. The nearest ancestor
  // as wide as the window clips it; `clip`, unlike `hidden`, makes no
  // scroll container, so everything in it still sticks.
  const across = whole ? null : acrossWindow(s.section);
  if (across) setStyles(s, across, { "overflow-x": "clip" });
  const offset = box.top - part.top;
  const layout = dockLayout(
    (1 - SHRINK) * first.w,
    (1 - SHRINK) * first.h,
    picture.w / picture.h,
    part.width,
    8,
    DOCK_MAX * smallViewportHeight(),
  );
  // The view's caption has scrolled up under the stage by the time a
  // picture docks, and sticks at its top; the docked picture's sticks
  // where it stands once its picture has docked.
  const captions = {
    first: measureCaption(captionOf(view.parentElement), layout.first.w, part, () => top),
    second: measureCaption(docked.caption, layout.second.w, part, (at) => top + at - offset - picture.y),
  };
  const under = (slot: Rect, c: Caption | null) => slot.y + slot.h + (c ? CAPTION_GAP + c.narrow : 0);
  return {
    box: docked.box,
    offset,
    left: box.left - part.left,
    height: box.height,
    below: parseFloat(getComputedStyle(docked.box).marginBottom) || 0,
    picture,
    clip: whole
      ? null
      : `inset(${picture.y}px ${box.width - picture.x - picture.w}px ${box.height - picture.y - picture.h}px ${picture.x}px)`,
    first,
    viewLeft: viewBox.left - part.left,
    viewWidth: viewBox.width,
    layout,
    captions,
    stage: Math.max(under(layout.first, captions.first), under(layout.second, captions.second)),
  };
}

/** A caption's measure: as it stands, and wrapped to `width`, its
 *  picture's in the stage, cut to two lines (set for the read, and taken
 *  off again). */
function measureCaption(el: HTMLElement | null, width: number, part: DOMRect, stick: (at: number) => number) {
  if (!el) return null;
  const box = el.getBoundingClientRect();
  const stage = { width: `${width}px`, ...CAPTION_CLAMP };
  const before = Object.keys(stage).map((name) => [name, el.style.getPropertyValue(name)] as const);
  for (const [name, value] of Object.entries(stage)) el.style.setProperty(name, value);
  const narrow = el.getBoundingClientRect();
  for (const [name, value] of before) el.style.setProperty(name, value);
  const offset = box.top - part.top;
  return {
    el,
    offset,
    left: narrow.left - part.left,
    height: box.height,
    below: parseFloat(getComputedStyle(el).marginBottom) || 0,
    narrow: narrow.height,
    width,
    stick: stick(offset),
  } satisfies Caption;
}

/** `c` centred under its picture where `picture` draws it, as far in as
 *  `fade` (the view's caption comes up from under the stage). */
function placeCaption(c: Caption | null, picture: Rect, part: DOMRect, fade: number) {
  if (!c) return;
  // Where it stands, sticky: the part's foot pushes it up by its height
  // in the column and its margin below, which keep their sum.
  const at = Math.min(Math.max(part.top + c.offset, c.stick), part.bottom - c.height - c.below);
  const x = picture.x + (picture.w - c.width) / 2 - (part.left + c.left);
  const y = picture.y + picture.h + CAPTION_GAP - at;
  const style = c.el.style;
  style.setProperty("position", "sticky");
  style.setProperty("top", `${c.stick}px`);
  style.setProperty("z-index", "12");
  style.setProperty("width", `${c.width}px`);
  // Wrapped narrower it is taller: the margin gives the column back the difference.
  style.setProperty("margin-bottom", `${c.below + c.height - c.narrow}px`);
  style.setProperty("transform", `translate(${x}px, ${y}px)`);
  style.setProperty("opacity", String(fade));
  for (const [name, value] of Object.entries(CAPTION_CLAMP)) style.setProperty(name, value);
}

/** The frame: each view shrunk as far as the part has scrolled, the next
 *  picture and the view moved into the stage as far as it has docked, and
 *  the row at the stage's foot. */
function drawStage(s: PhoneState) {
  s.frame = 0;
  // A page that swapped its view (a tab, a build that arrived) is measured anew.
  if (s.stages.some(({ view, dock }) => !view.isConnected || (dock && !dock.box.isConnected))) return measureStage(s);
  const part = s.section.getBoundingClientRect();
  for (const one of s.stages) {
    const { offset, height, top, row, rowHeight, gap, dock } = one;
    const scale = shrinkScale(top - (part.top + offset), height);
    let stage = height * scale;
    const p = dock ? dockProgress(part.top + dock.offset + dock.picture.y, top + stage + gap + rowHeight, top) : 0;
    if (!dock || p <= 0) drawUndocked(s, one, part, scale);
    else {
      stage = lerp(stage, dock.stage, p);
      drawDocking(s, one, dock, part, scale, stage, p);
    }
    // The row sticks at the stage's foot as it is drawn, shrunk or not.
    row?.style.setProperty("top", `${top + stage + gap}px`);
  }
}

/** Where a stuck view's picture is drawn at the part's foot: up with the
 *  row under it, as far as the foot pushes the row (that is the row's own
 *  sticking), since the browser lets the view's box go by its unshrunk
 *  height, before the row, and the picture had left while its row of buttons
 *  stayed (Marcel, 2026-12-14: "Es scheint als würde das Bild zu früh
 *  überscrollt werden"). 0 while the view stands where it scrolls to. */
export function footShift(
  { offset, height, top, row, rowHeight, gap }: Pick<Stage, "offset" | "height" | "top" | "row" | "rowHeight" | "gap">,
  part: { top: number; bottom: number },
  stage: number,
): number {
  if (part.top + offset > top) return 0;
  const shift = Math.min(0, part.bottom - (top + stage + (row ? gap + rowHeight : 0)));
  const boxTop = Math.min(top, part.bottom - height);
  return top + shift - boxTop;
}

/** A view shrunk, and nothing docked beside it (yet, or any more). */
function drawUndocked(s: PhoneState, one: Stage, part: DOMRect, scale: number) {
  const { view, height, dock, foot } = one;
  const dy = footShift(one, { top: part.top, bottom: part.top + foot }, height * scale);
  const moves = [dy !== 0 ? `translateY(${dy}px)` : "", scale < 1 ? `scale(${scale})` : ""].filter(Boolean);
  view.style.transform = moves.join(" ");
  view.style.removeProperty("transform-origin");
  view.style.removeProperty("box-shadow");
  if (!dock) return;
  dock.box.style.transform = "";
  dock.box.style.removeProperty("clip-path");
  unplace(dock.captions.first);
  unplace(dock.captions.second);
  s.section.style.removeProperty("--dock-h");
  s.section.style.removeProperty("--dock-shift");
  s.section.removeAttribute("data-docking");
}

/** The view and the next picture `p` of the way (above 0, to 1) from where
 *  they stand to their places in a stage `stage` pixels tall. */
function drawDocking(
  s: PhoneState,
  { view, offset, height, top, row, rowHeight, gap }: Stage,
  dock: Dock,
  part: DOMRect,
  scale: number,
  stage: number,
  p: number,
) {
  const { layout, first, picture, captions } = dock;
  const left = part.left;
  // At the part's foot the stage leaves as one, as far up as the
  // foot pushes the row under it (that is the row's own sticking).
  const shift = Math.min(0, part.bottom - (top + stage + (row ? gap + rowHeight : 0)));
  // Where the view's box stands: stuck, or pushed up by the foot by
  // its own height, sooner or later than the stage.
  const viewTop = Math.min(Math.max(part.top + offset, top), part.bottom - height);
  // The view's picture as the shrink draws it (from its top centre),
  // on its way to its place in the stage.
  const viewLeft = left + dock.viewLeft;
  const shrunk: Rect = {
    x: viewLeft + dock.viewWidth / 2 + scale * (first.x - dock.viewWidth / 2),
    y: viewTop + scale * first.y,
    w: scale * first.w,
    h: scale * first.h,
  };
  const firstAt = lerpRect(shrunk, { ...layout.first, x: left + layout.first.x, y: top + shift + layout.first.y }, p);
  view.style.setProperty("transform-origin", "0 0");
  view.style.transform = toRect(first, viewLeft, viewTop, firstAt);
  // The stage's cover (`app.css`, `--dock-h`) hides what scrolls past
  // beside and under the two, so the view's own covers go.
  view.style.setProperty("box-shadow", "none");
  // The docked box stands where it scrolls to, or sticks, until the
  // part's foot takes it on (its margin below with it).
  const boxTop = Math.min(Math.max(part.top + dock.offset, top - picture.y), part.bottom - dock.height - dock.below);
  const boxLeft = left + dock.left;
  const unstuck: Rect = { x: boxLeft + picture.x, y: boxTop + picture.y, w: picture.w, h: picture.h };
  const secondAt = lerpRect(
    unstuck,
    { ...layout.second, x: left + layout.second.x, y: top + shift + layout.second.y },
    p,
  );
  dock.box.style.setProperty("transform-origin", "0 0");
  dock.box.style.transform = toRect(picture, boxLeft, boxTop, secondAt);
  if (dock.clip) dock.box.style.setProperty("clip-path", dock.clip);
  placeCaption(captions.first, firstAt, part, p);
  placeCaption(captions.second, secondAt, part, 1);
  s.section.style.setProperty("--dock-h", `${stage}px`);
  s.section.style.setProperty("--dock-shift", `${shift}px`);
  s.section.setAttribute("data-docking", "");
}
