/**
 * The page of the pucks that part at a right angle against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the right angle at every offset of equal pucks;
 * 44° and 136° for a lighter and a heavier one; 85° with a loss; the full hit without an angle; the pucks running on
 * faked frames; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom a push goes straight to its end, but for the one test that
 * lets the pucks run.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RightanglePage, RightanglePreview } from "./rightangle-page";

const X = E.rightangle;
const S = X.play.status;
const between = (line: string, value: string) => line.replace("{{between}}", value);
const right = (pushed: string, struck: string) => S.right.replace("{{pushed}}", pushed).replace("{{struck}}", struck);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number, whose name carries its unit. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** Where the scene's pushed puck is: the last circle drawn before the words' own two. */
const pushedX = async () => {
  const circles = (await scene()).querySelectorAll("circle");
  return Number(circles[circles.length - 3].getAttribute("cx"));
};
/** jsdom has no matchMedia; here it answers as the browser of a reader who did or did not ask for reduced motion. */
const motion = (reduced: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));

beforeEach(() => {
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the pucks that part at a right angle", () => {
  it("draws the table, the momenta, the chart and the trick, every equation explained", async () => {
    renderWithProviders(<RightanglePage />);
    await scene();
    for (const name of [X.view_triangle, X.view_chart, X.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(right("60.0", "30.0"));
  });

  it("keeps the right angle at any offset and speed while the pucks weigh the same", async () => {
    renderWithProviders(<RightanglePage />);
    await scene();
    typeIn(`${X.play.offset} (%)`, "20");
    expect(status()).toContain(right("78.5", "11.5"));
    typeIn(`${X.play.offset} (%)`, "80");
    typeIn(`${X.play.speed} (m/s)`, "1");
    expect(status()).toContain(right("36.9", "53.1"));
  });

  it("parts narrower with a lighter puck or a loss, wider with a heavier one", async () => {
    renderWithProviders(<RightanglePage />);
    await scene();
    pick(X.play.light);
    expect(status()).toContain(between(S.narrow, "43.9"));
    pick(X.play.heavy);
    expect(status()).toContain(between(S.wide, "136.1"));
    pick(X.play.equal);
    typeIn(X.play.restitution, "0.9");
    expect(status()).toContain(between(S.narrow, "85.1"));
    expect(screen.getByText(X.play.too_light)).toBeInTheDocument();
  });

  it("tells a full hit apart: the puck stops, runs on or comes back", async () => {
    renderWithProviders(<RightanglePage />);
    await scene();
    typeIn(`${X.play.offset} (%)`, "0");
    expect(status()).toContain(S.stops);
    expect(screen.getByText(X.play.no_fork)).toBeInTheDocument();
    pick(X.play.light);
    expect(status()).toContain(S.ahead);
    pick(X.play.heavy);
    expect(status()).toContain(S.back);
  });

  it("runs to the hit and on, and lays the pucks back at a change", async () => {
    motion(false);
    // The frames are taken by hand: each call lets 50 ms pass.
    let now = 0;
    let waiting: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const pass = (seconds: number) => {
      for (let k = 0; k < seconds * 20; k += 1) {
        const calls = waiting;
        waiting = [];
        now += 50;
        act(() => calls.forEach((call) => call(now)));
      }
    };
    renderWithProviders(<RightanglePage />);
    const start = await pushedX();
    press(X.play.push);
    pass(0.5);
    const under = await pushedX();
    expect(under).toBeGreaterThan(start);
    pass(2);
    expect(await pushedX()).toBeGreaterThan(under);
    typeIn(`${X.play.speed} (m/s)`, "0.6");
    expect(await pushedX()).toBeCloseTo(start, 6);
  });

  it("sets up the first case and the one with a loss", async () => {
    renderWithProviders(<RightanglePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(X.play.offset)).toMatch(/^30\b/);
    act(() => fireEvent.click(buttons[5]));
    expect(status()).toContain(between(S.narrow, "85.1"));
  });

  it("previews the hit, no controls", async () => {
    renderWithProviders(<RightanglePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
