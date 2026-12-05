import { useRef, type CSSProperties } from "react";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SHRINK, laidOut, shrinkScale, stageOrder, usePhoneStage } from "./phone-stage";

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
const HEADER = 56;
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
function Part({ sticky = true }: { sticky?: boolean }) {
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
              <svg data-testid="view" style={sticky ? { position: "sticky", top: `${HEADER}px` } : undefined} />
              <figcaption data-testid="caption">What it shows</figcaption>
            </figure>
            <div data-testid="chart" />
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

function renderPart(sticky = true) {
  const rendered = render(<Part sticky={sticky} />);
  const get = (id: string) => rendered.getByTestId(id) as HTMLElement | SVGElement;
  const gap = parseFloat(getComputedStyle(rendered.getByTestId("part")).rowGap) || 0;
  return { ...rendered, get, view: get("view"), row: get("row"), gap };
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
    const view = this.getAttribute("data-testid") === "view";
    return new DOMRect(0, partTop + (view ? VIEW_IN_PART : 0), 360, view ? VIEW_HEIGHT : 0);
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
    expect(row.style.top).toBe(`${HEADER + VIEW_HEIGHT + gap}px`);
    scrollTo(HEADER - VIEW_IN_PART - 3 * VIEW_HEIGHT);
    expect(row.style.top).toBe(`${HEADER + VIEW_HEIGHT * (1 - SHRINK) + gap}px`);
  });

  it("leaves the view whole until it reaches the header", () => {
    const { view } = renderPart();
    scrollTo(200);
    expect(view.style.transform).toBe("");
    scrollTo(HEADER - VIEW_IN_PART);
    expect(view.style.transform).toBe("");
  });

  it("shrinks the stuck view as the reader scrolls on, and lets it grow back on the way up", () => {
    const { view } = renderPart();
    const stuckAt = HEADER - VIEW_IN_PART;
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
