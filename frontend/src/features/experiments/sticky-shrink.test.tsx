import { useRef } from "react";
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SHRINK, shrinkScale, useStickyShrink } from "./sticky-shrink";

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

// jsdom lays nothing out: the part's and the view's places are given here, as
// a phone's browser would measure them, and the frames run when the test says.
let partTop = 0;
let frames: FrameRequestCallback[] = [];
const VIEW_IN_PART = 100;
const VIEW_HEIGHT = 400;
const HEADER = 56;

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

function Part({ sticky = true }: { sticky?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useStickyShrink(ref);
  return (
    <section ref={ref} data-testid="part">
      {/* An SVG, as the drawings that stick are: it has no offsetHeight. */}
      <svg
        className="sticky-view"
        data-testid="view"
        style={sticky ? { position: "sticky", top: `${HEADER}px` } : undefined}
      />
    </section>
  );
}

function renderPart(sticky = true) {
  const rendered = render(<Part sticky={sticky} />);
  return { ...rendered, view: rendered.getByTestId("view") };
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

  it("leaves a view alone that does not stick", () => {
    const { view } = renderPart(false);
    scrollTo(-1000);
    expect(view.style.transform).toBe("");
  });

  it("gives the view back whole when the page goes", () => {
    const { view, unmount } = renderPart();
    scrollTo(-1000);
    expect(view.style.transform).not.toBe("");
    unmount();
    expect(view.style.transform).toBe("");
    expect(view.style.getPropertyValue("--view-w")).toBe("");
  });
});

describe("from md up", () => {
  beforeEach(() => phone(false));

  it("leaves the view as it is, wherever the page is scrolled", () => {
    const { view } = renderPart();
    scrollTo(-1000);
    expect(view.style.transform).toBe("");
  });
});
