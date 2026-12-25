/**
 * The sofa round the corner, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the corridor, the sofa and the trick, every equation explained; a hole too small, too large and best; the other shapes; the
 * sofa pushed round; the view that goes along with it; a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so the way round takes no time.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SofaPage, SofaPreview } from "./sofa-page";

const S = E.sofa;
const P = S.play;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (text: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""))).toContain(text);
const corner = () => screen.findByRole("img", { name: S.view_corner });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const place = () => screen.getByTestId("sofa").getAttribute("transform");

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets the sofa go on for so many frames of a tenth of a second. */
function run(count: number) {
  clock = Math.max(clock, performance.now());
  for (let i = 0; i < count && frames.length > 0; i++) {
    const due = frames;
    frames = [];
    clock += 100;
    act(() => due.forEach((frame) => frame(clock)));
  }
}

beforeEach(() => {
  mockExperiments();
  frames = [];
  clock = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the sofa round the corner", () => {
  it("draws the corridor, the sofa and the trick, every equation explained", async () => {
    renderWithProviders(<SofaPage />);
    await corner();
    expect(screen.getByRole("img", { name: S.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    says(fill(P.status.fits, { area: "2.12" }));
    expect(screen.queryByTestId("in-wall")).not.toBeInTheDocument();
  });

  it("stops a sofa whose hole is too small, lets a larger one pass, and finds the best", async () => {
    renderWithProviders(<SofaPage />);
    await corner();
    setSlider(P.hole, "0.3");
    says(fill(P.status.cut, { cut: "10.0" }));
    expect(screen.getByTestId("in-wall")).toBeInTheDocument();
    setSlider(P.hole, "0.5");
    says(fill(P.status.spare, { area: "1.98" }));
    press(P.best);
    says(fill(P.status.best, { area: "2.21" }));
  });

  it("speaks of no hole where there is none", async () => {
    renderWithProviders(<SofaPage />);
    await corner();
    setSlider(P.middle, "0");
    setSlider(P.hole, "0");
    says(fill(P.status.halfdisc, { area: "1.57" }));
  });

  it("has three other shapes, without the handset's sliders", async () => {
    renderWithProviders(<SofaPage />);
    await corner();
    for (const [shape, area] of [
      ["square", "1.00"],
      ["halfdisc", "1.57"],
      ["gerver", "2.22"],
    ] as const) {
      choose(P.shapes[shape]);
      says(fill(P.status[shape], { area }));
      expect(screen.queryByRole("slider", { name: P.hole })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: P.best })).not.toBeInTheDocument();
    }
  });

  it("pushes the sofa round the corner, and turns the corridor for whoever goes along", async () => {
    renderWithProviders(<SofaPage />);
    await corner();
    const before = place();
    press(P.push);
    run(200);
    await waitFor(() => expect(place()).toContain("rotate(-90)"));
    expect(place()).not.toBe(before);
    act(() => fireEvent.click(screen.getByRole("switch", { name: P.ride })));
    expect(screen.getByRole("img", { name: S.view_ride })).toBeInTheDocument();
    expect(screen.getByTestId("corridor").getAttribute("transform")).toContain("rotate(90)");
  });

  it("sets up a case in the middle of its turn", async () => {
    renderWithProviders(<SofaPage />);
    await corner();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => says(fill(P.status.cut, { cut: "20.0" })));
    expect(place()).toContain("rotate(-45");
  });

  it("previews Gerver's sofa in its turn, no controls", async () => {
    renderWithProviders(<SofaPreview paused />);
    expect(await corner()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
