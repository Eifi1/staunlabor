import { useRef, type CSSProperties } from "react";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DOCK_LEAST,
  DOCK_MAX,
  SHRINK,
  dockLayout,
  dockProgress,
  laidOut,
  footShift,
  shrinkScale,
  stageOrder,
  usePhoneStage,
} from "./phone-stage";

describe("the scale of the stuck view", () => {
  it("is whole until the view has stuck", () => {
    expect(shrinkScale(-40, 400)).toBe(1);
    expect(shrinkScale(0, 400)).toBe(1);
  });

  it("shrinks as far as the reader scrolls, by SHRINK at the most", () => {
    expect(shrinkScale(0.5 * SHRINK * 400, 400)).toBeCloseTo(1 - SHRINK / 2);
    expect(shrinkScale(SHRINK * 400, 400)).toBeCloseTo(1 - SHRINK);
    expect(shrinkScale(2000, 400)).toBeCloseTo(1 - SHRINK);
  });

  it("is whole for a view with no height", () => {
    expect(shrinkScale(100, 0)).toBe(1);
  });
});

describe("a stuck view at the part's foot", () => {
  // A view 400 px tall stuck at 60 px, shrunk to 260, its row of buttons
  // 40 px tall 16 px under it: the stage reaches down to 60 + 260 + 16 + 40.
  const one = { offset: 300, height: 400, top: 60, row: document.createElement("div"), rowHeight: 40, gap: 16 };
  const stage = 260;

  it("is not moved while it stands where it scrolls to", () => {
    expect(footShift(one, { top: 0, bottom: 2000 }, stage)).toBe(0);
  });

  it("is not moved while it sticks and the foot is far", () => {
    expect(footShift(one, { top: -500, bottom: 1500 }, stage)).toBe(0);
  });

  it("stays stuck while the browser has pushed its unshrunk box up", () => {
    // The foot at 420: the box is pushed up to 420 − 400 = 20, but the stage
    // ends at 60 + 260 + 16 + 40 = 376, above the foot: the picture stays at 60.
    expect(footShift(one, { top: -1500, bottom: 420 }, stage)).toBe(40);
  });

  it("leaves with its row, not by its unshrunk height before it", () => {
    // The foot at 350: the box stands at 350 − 400 = −50; the stage has to end
    // at the foot, so the picture's top stands at 350 − 40 − 16 − 260 = 34.
    const part = { top: -1500, bottom: 350 };
    expect(footShift(one, part, stage)).toBe(84);
    expect(-50 + footShift(one, part, stage) + stage + one.gap + one.rowHeight).toBe(part.bottom);
  });
});

describe("two pictures docked side by side", () => {
  const WIDTH = 360;
  const GAP = 8;
  const ROOM = WIDTH - GAP;

  it("keep the view's size, moved aside, and give the next picture the room left", () => {
    const { first, second, height } = dockLayout(234, 220, 1, WIDTH, GAP, 1000);
    expect([first.w, first.h, first.y]).toEqual([234, 220, 0]);
    expect(second.w).toBeCloseTo(ROOM - 234);
    expect(second.h).toBeCloseTo(ROOM - 234);
    expect(height).toBe(220);
    expect(first.x).toBeCloseTo(0);
    expect(second.x).toBeCloseTo(234 + GAP);
    // The lower one stands level with the view's middle.
    expect(second.y + second.h / 2).toBeCloseTo(first.h / 2);
  });

  it("make the view narrower only as far as the next picture's least share needs", () => {
    const { first, second } = dockLayout(340, 100, 1, WIDTH, GAP, 1000);
    expect(first.w).toBeCloseTo((1 - DOCK_LEAST) * ROOM);
    expect(first.h).toBeCloseTo((100 * first.w) / 340);
    expect(second.w).toBeCloseTo(DOCK_LEAST * ROOM);
  });

  it("let a tall picture beside a strip make the stage taller, the strip at its top", () => {
    // The pendulum wave: its row from above a strip, its row from the end tall.
    const { first, second, height } = dockLayout(238, 67, 0.72, WIDTH, GAP, 1000);
    expect(first.y).toBe(0);
    expect(second.h).toBeCloseTo((ROOM - 238) / 0.72);
    expect(height).toBeCloseTo(second.h);
  });

  it("are no taller than the stage may be, and stand in the middle of the width then", () => {
    const { first, second, height } = dockLayout(100, 100, 0.5, WIDTH, GAP, 120);
    expect(height).toBe(120);
    expect([second.w, second.h]).toEqual([60, 120]);
    expect(first.x).toBeCloseTo((WIDTH - (100 + GAP + 60)) / 2);
  });

  it("dock as the picture rises from under the row to the stage's top", () => {
    expect(dockProgress(500, 300, 56)).toBe(0);
    expect(dockProgress(300, 300, 56)).toBe(0);
    expect(dockProgress(178, 300, 56)).toBeCloseTo(0.5);
    expect(dockProgress(56, 300, 56)).toBe(1);
    expect(dockProgress(-400, 300, 56)).toBe(1);
  });
});

describe("the order on a phone", () => {
  const box = (name: string) => Object.assign(document.createElement("div"), { id: name });
  const ids = (boxes: Element[]) => boxes.map((b) => b.id);

  it("puts the row, the caption and the choices after the view, the rest as it was", () => {
    const [label, title, row, choices, figure, chart, column] = [
      "label",
      "title",
      "row",
      "choices",
      "figure",
      "chart",
      "column",
    ].map(box);
    const view = figure.appendChild(box("view"));
    const caption = figure.appendChild(box("caption"));
    Object.defineProperty(figure, "tagName", { value: "FIGURE" });
    const order = stageOrder([label, title, row, choices, view, caption, chart, column], view, row, choices);
    expect(ids(order)).toEqual(["label", "title", "view", "row", "caption", "choices", "chart", "column"]);
  });

  it("leaves out what the card does not have, and a view it does not hold", () => {
    const [title, view, column] = ["title", "view", "column"].map(box);
    expect(ids(stageOrder([title, view, column], view, null, null))).toEqual(["title", "view", "column"]);
    expect(ids(stageOrder([title, column], view, null, null))).toEqual(["title", "column"]);
    // A row in another column is not this column's to move.
    expect(ids(stageOrder([title, view, column], view, box("elsewhere"), null))).toEqual(["title", "view", "column"]);
  });

  it("lays out the children of a box laid flat, all the way down", () => {
    const column = box("column");
    const outer = column.appendChild(box("outer"));
    outer.style.display = "contents";
    const inner = outer.appendChild(box("inner"));
    inner.style.display = "contents";
    inner.appendChild(box("a"));
    outer.appendChild(box("b"));
    column.appendChild(box("c"));
    expect(ids(laidOut(column))).toEqual(["a", "b", "c"]);
  });
});

// jsdom lays nothing out: the part's and the view's places are given here, as
// a phone's browser would measure them, and the frames run when the test says.
let partTop = 0;
let frames: FrameRequestCallback[] = [];
const VIEW_IN_PART = 100;
const VIEW_HEIGHT = 400;
const NEXT_IN_PART = 1000;
const NEXT_HEIGHT = 300;
const PART_HEIGHT = 3000;
const CAPTION_IN_PART = 540;
const CAPTION_HEIGHT = 20;
/** Where the view sticks: `app.css`'s `--stage-top`, a few pixels under the header. */
const STAGE_TOP = 62;
const FLAT: CSSProperties = { display: "contents" };

function phone(matches: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

/** "Try it" as `app.css` lays it out on a phone: the cards, their headers,
 *  the grid and the views flat, the part one column. */
type Next = "picture" | "chart" | "boxed";

function Part({ sticky = true, next }: { sticky?: boolean; next?: Next }) {
  const ref = useRef<HTMLElement>(null);
  usePhoneStage(ref);
  return (
    <section ref={ref} data-testid="part" style={{ display: "flex", flexDirection: "column", rowGap: "16px" }}>
      <h2 data-testid="label">Try it</h2>
      <div className="widget-card" style={FLAT}>
        <div className="widget-head" style={FLAT}>
          <div style={FLAT}>
            <div data-testid="title">The title</div>
            <div className="widget-actions" data-testid="row">
              <button type="button">Run</button>
            </div>
          </div>
        </div>
        <div className="side-grid" style={FLAT}>
          <div className="side-top" data-testid="choices">
            <button type="button">Copper</button>
          </div>
          <div className="side-views" style={FLAT}>
            <figure style={FLAT}>
              {/* An SVG, as the drawings that stick are: it has no offsetHeight. */}
              <svg data-testid="view" style={sticky ? { position: "sticky", top: `${STAGE_TOP}px` } : undefined} />
              <figcaption data-testid="caption">What it shows</figcaption>
            </figure>
            <div data-testid="chart" />
            {next && (
              <figure data-testid="next-figure">
                {next === "chart" ? (
                  <div className="recharts-wrapper">
                    <svg data-testid="next" />
                  </div>
                ) : next === "boxed" ? (
                  // A box that holds more than its picture: it is cut down to it.
                  <div data-testid="next-box">
                    <svg data-testid="next" />
                  </div>
                ) : (
                  <svg data-testid="next" />
                )}
                <figcaption data-testid="next-caption">From the end</figcaption>
              </figure>
            )}
          </div>
          <div data-testid="column" />
        </div>
      </div>
      <div className="widget-card" style={FLAT}>
        <div data-testid="later" />
      </div>
    </section>
  );
}

const SHOWN = ["label", "title", "view", "row", "caption", "choices", "chart", "column", "later"];

function renderPart(sticky = true, next?: Next) {
  const rendered = render(<Part sticky={sticky} next={next} />);
  const get = (id: string) => rendered.getByTestId(id) as HTMLElement | SVGElement;
  const gap = parseFloat(getComputedStyle(rendered.getByTestId("part")).rowGap) || 0;
  return { ...rendered, get, view: get("view"), row: get("row"), part: get("part"), gap };
}

/** Scrolls so the part's top stands at `top`, and runs the frame it asked for. */
function scrollTo(top: number) {
  partTop = top;
  act(() => {
    window.dispatchEvent(new Event("scroll"));
    const due = frames;
    frames = [];
    for (const frame of due) frame(0);
  });
}

beforeEach(() => {
  partTop = 0;
  frames = [];
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const id = this.getAttribute("data-testid");
    if (id === "view") return new DOMRect(0, partTop + VIEW_IN_PART, 360, VIEW_HEIGHT);
    // The next picture, while the page lays its figure flat or not.
    if (id === "next" || id === "next-figure") return new DOMRect(0, partTop + NEXT_IN_PART, 360, NEXT_HEIGHT);
    if (id === "next-box") return new DOMRect(0, partTop + NEXT_IN_PART, 360, NEXT_HEIGHT + 120);
    if (id === "part") return new DOMRect(0, partTop, 360, PART_HEIGHT);
    // The captions: the view's after the row, the next picture's under it.
    if (id === "caption") return new DOMRect(0, partTop + CAPTION_IN_PART, 360, CAPTION_HEIGHT);
    if (id === "next-caption") return new DOMRect(0, partTop + NEXT_IN_PART + NEXT_HEIGHT, 360, CAPTION_HEIGHT);
    return new DOMRect(0, partTop, 360, 0);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("on a phone", () => {
  beforeEach(() => phone(true));

  it("shows the card's buttons, the caption and the choices under the view, the rest as the markup has it", () => {
    const { get } = renderPart();
    expect(SHOWN.map((id) => Number(get(id).style.order))).toEqual(SHOWN.map((_, i) => i));
  });

  it("keeps the row of buttons stuck at the view's foot as it shrinks", () => {
    const { row, gap } = renderPart();
    expect(row.hasAttribute("data-stage-row")).toBe(true);
    expect(row.style.top).toBe(`${STAGE_TOP + VIEW_HEIGHT + gap}px`);
    scrollTo(STAGE_TOP - VIEW_IN_PART - 3 * VIEW_HEIGHT);
    expect(row.style.top).toBe(`${STAGE_TOP + VIEW_HEIGHT * (1 - SHRINK) + gap}px`);
  });

  it("leaves the view whole until it reaches the header", () => {
    const { view } = renderPart();
    scrollTo(200);
    expect(view.style.transform).toBe("");
    scrollTo(STAGE_TOP - VIEW_IN_PART);
    expect(view.style.transform).toBe("");
  });

  it("shrinks the stuck view as the reader scrolls on, and lets it grow back on the way up", () => {
    const { view } = renderPart();
    const stuckAt = STAGE_TOP - VIEW_IN_PART;
    scrollTo(stuckAt - 0.5 * SHRINK * VIEW_HEIGHT);
    expect(view.style.transform).toBe(`scale(${1 - SHRINK / 2})`);
    scrollTo(stuckAt - 3 * VIEW_HEIGHT);
    expect(view.style.transform).toBe(`scale(${1 - SHRINK})`);
    scrollTo(stuckAt + 10);
    expect(view.style.transform).toBe("");
  });

  it("measures the view where it would stand without sticking, and leaves it sticky", () => {
    const { view } = renderPart();
    expect(view.style.position).toBe("sticky");
  });

  it("gives the covers beside the view its width, so they touch it at any size", () => {
    const { view } = renderPart();
    expect(view.style.getPropertyValue("--view-w")).toBe("360px");
  });

  it("leaves a part alone whose view does not stick", () => {
    const { view, row, get } = renderPart(false);
    scrollTo(-1000);
    expect(view.style.transform).toBe("");
    expect(row.hasAttribute("data-stage-row")).toBe(false);
    expect(get("choices").style.order).toBe("");
  });

  it("gives every box back as it was when the page goes", () => {
    const { view, row, get, unmount } = renderPart();
    const boxes = SHOWN.map(get);
    scrollTo(-1000);
    expect(view.style.transform).not.toBe("");
    unmount();
    expect(view.style.transform).toBe("");
    expect(view.style.getPropertyValue("--view-w")).toBe("");
    expect(row.hasAttribute("data-stage-row")).toBe(false);
    expect(row.style.top).toBe("");
    expect(boxes.map((box) => box.style.order)).toEqual(SHOWN.map(() => ""));
  });
});

describe("the next picture on a phone", () => {
  beforeEach(() => phone(true));

  // The view shrunk, the row (no height here) under it: the picture docks
  // from when its top rises past the row's foot to when it reaches the header.
  const START = STAGE_TOP + VIEW_HEIGHT * (1 - SHRINK) + 16;
  const BEFORE = START - NEXT_IN_PART + 50;
  const HALF = (START + STAGE_TOP) / 2 - NEXT_IN_PART;
  const DOCKED = STAGE_TOP - NEXT_IN_PART - 500;
  const layout = () =>
    dockLayout(
      (1 - SHRINK) * 360,
      (1 - SHRINK) * VIEW_HEIGHT,
      360 / NEXT_HEIGHT,
      360,
      8,
      DOCK_MAX * window.innerHeight,
    );

  it("stays where it is until it rises to the row under the view", () => {
    const { get, part, view } = renderPart(true, "picture");
    scrollTo(BEFORE);
    expect(get("next").style.transform).toBe("");
    expect(part.hasAttribute("data-docking")).toBe(false);
    expect(view.style.transform).toBe(`scale(${1 - SHRINK})`);
  });

  // The stage's height with the two captions under the pictures.
  const stage = () => {
    const { first, second } = layout();
    return Math.max(first.y + first.h, second.y + second.h) + 4 + CAPTION_HEIGHT;
  };

  /** Where the browser holds a sticky box: at `stick` once scrolled there,
   *  pushed up by the part's foot by its `height`. */
  const stuck = (inPart: number, stick: number, height: number) =>
    Math.min(Math.max(partTop + inPart, stick), partTop + PART_HEIGHT - height);
  /** A box's translation, as `translate(x, y)` leads its transform. */
  const moved = (el: HTMLElement | SVGElement) =>
    (/translate\(([-\d.e]+)px, ([-\d.e]+)px\)/.exec(el.style.transform) ?? []).slice(1, 3).map(Number);

  it("docks beside the view as the reader scrolls on, each fitted to its share of the stage", () => {
    const { get, part, view, row, gap } = renderPart(true, "picture");
    scrollTo(DOCKED);
    const { first, second } = layout();
    expect(part.hasAttribute("data-docking")).toBe(true);
    expect(part.style.getPropertyValue("--dock-h")).toBe(`${stage()}px`);
    expect(view.style.transform).toMatch(new RegExp(`scale\\(${first.w / 360}\\)$`));
    expect(get("next").style.transform).toMatch(new RegExp(`scale\\(${second.w / 360}\\)$`));
    expect(row.style.top).toBe(`${STAGE_TOP + stage() + gap}px`);
  });

  it("takes each picture's caption along, under it and as wide as it", () => {
    const { get } = renderPart(true, "picture");
    scrollTo(DOCKED);
    const { first, second } = layout();
    for (const [id, slot, stick] of [
      // The view's caption has scrolled up under the stage and sticks at its
      // top; the next picture's where it stands once its picture has docked.
      ["caption", first, STAGE_TOP],
      ["next-caption", second, STAGE_TOP + NEXT_HEIGHT],
    ] as const) {
      const caption = get(id);
      const inPart = id === "caption" ? CAPTION_IN_PART : NEXT_IN_PART + NEXT_HEIGHT;
      expect([caption.style.position, caption.style.top, caption.style.zIndex]).toEqual(["sticky", `${stick}px`, "12"]);
      expect(caption.style.width).toBe(`${slot.w}px`);
      const [x, y] = moved(caption);
      expect(x).toBeCloseTo(slot.x);
      expect(stuck(inPart, stick, CAPTION_HEIGHT) + y).toBeCloseTo(STAGE_TOP + slot.y + slot.h + 4);
      expect(caption.style.opacity).toBe("1");
    }
  });

  it("leaves the captions in the column until the picture docks, and on the way back", () => {
    const { get } = renderPart(true, "picture");
    scrollTo(BEFORE);
    expect([get("caption").style.position, get("next-caption").style.transform]).toEqual(["", ""]);
    scrollTo(DOCKED);
    scrollTo(BEFORE);
    for (const id of ["caption", "next-caption"]) {
      const { style } = get(id);
      expect([style.position, style.top, style.zIndex, style.width, style.transform, style.opacity]).toEqual([
        "",
        "",
        "",
        "",
        "",
        "",
      ]);
    }
  });

  it("leaves the part's foot as one stage, both pictures with the row", () => {
    const { get, part, view, row, gap } = renderPart(true, "picture");
    const { first, second } = layout();
    // The part ends 100 pixels above the stage's foot, the row's.
    const foot = STAGE_TOP + stage() + gap;
    scrollTo(foot - 100 - PART_HEIGHT);
    expect(part.style.getPropertyValue("--dock-shift")).toBe("-100px");
    expect(row.style.top).toBe(`${foot}px`);
    // The view's box is pushed up by its own height, the docked one's by its
    // own: each picture is drawn 100 pixels up all the same.
    expect(stuck(VIEW_IN_PART, STAGE_TOP, VIEW_HEIGHT) + moved(view)[1]).toBeCloseTo(STAGE_TOP - 100 + first.y);
    expect(stuck(NEXT_IN_PART, STAGE_TOP, NEXT_HEIGHT) + moved(get("next"))[1]).toBeCloseTo(STAGE_TOP - 100 + second.y);
  });

  it("is on its way halfway up, and goes back to its place on the way up", () => {
    const { get, part, view } = renderPart(true, "picture");
    scrollTo(HALF);
    const k = Number(/scale\(([\d.]+)\)$/.exec(get("next").style.transform)?.[1]);
    expect(k).toBeCloseTo((1 + layout().second.w / 360) / 2);
    scrollTo(BEFORE);
    expect(get("next").style.transform).toBe("");
    expect(view.style.transform).toBe(`scale(${1 - SHRINK})`);
    expect(part.hasAttribute("data-docking")).toBe(false);
  });

  it("sticks where it docks, its figure laid flat so the caption stays in the column", () => {
    const { get } = renderPart(true, "picture");
    expect(get("next-figure").style.display).toBe("contents");
    expect(get("next").style.position).toBe("sticky");
    expect(get("next").style.top).toBe(`${STAGE_TOP}px`);
    expect(get("next-caption").style.order).not.toBe("");
  });

  it("leaves a chart where it is", () => {
    const { get, part } = renderPart(true, "chart");
    scrollTo(DOCKED);
    expect(get("next").style.transform).toBe("");
    expect(get("next").style.position).toBe("");
    expect(part.hasAttribute("data-docking")).toBe(false);
  });

  it("gives everything back when the page goes", () => {
    const { get, part, view, unmount } = renderPart(true, "picture");
    scrollTo(DOCKED);
    const next = get("next");
    const figure = get("next-figure");
    const caption = get("next-caption");
    const viewCaption = get("caption");
    unmount();
    expect([next.style.transform, next.style.position, next.style.top, next.style.zIndex]).toEqual(["", "", "", ""]);
    expect([view.style.transform, view.style.transformOrigin, view.style.boxShadow]).toEqual(["", "", ""]);
    expect([figure.style.display, caption.style.marginTop]).toEqual(["", ""]);
    expect(part.style.getPropertyValue("--dock-h")).toBe("");
    expect(part.style.getPropertyValue("--dock-shift")).toBe("");
    expect(part.hasAttribute("data-docking")).toBe(false);
    for (const { style } of [viewCaption, caption]) {
      expect([style.position, style.width, style.marginBottom, style.transform]).toEqual(["", "", "", ""]);
    }
  });

  it("keeps a box cut down to its picture from widening the page, as WebKit let it", () => {
    // The part's own wrapper is as wide as the window here.
    vi.stubGlobal("innerWidth", 360);
    const { get, part, unmount } = renderPart(true, "boxed");
    const across = part.parentElement!;
    scrollTo(DOCKED);
    expect(get("next-box").style.clipPath).toMatch(/^inset\(/);
    expect(across.style.overflowX).toBe("clip");
    unmount();
    expect(across.style.overflowX).toBe("");
  });

  it("leaves the page's width alone for a box that is just its picture", () => {
    vi.stubGlobal("innerWidth", 360);
    const { part } = renderPart(true, "picture");
    scrollTo(DOCKED);
    expect(part.parentElement!.style.overflowX).toBe("");
  });
});

describe("from md up", () => {
  beforeEach(() => phone(false));

  it("leaves every box as it is, wherever the page is scrolled", () => {
    const { view, row, get } = renderPart();
    scrollTo(-1000);
    expect(view.style.transform).toBe("");
    expect(row.hasAttribute("data-stage-row")).toBe(false);
    expect(SHOWN.map((id) => get(id).style.order)).toEqual(SHOWN.map(() => ""));
  });
});
