/**
 * The coast that keeps growing, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the walk, the chart and the trick, every equation explained; half the stride, more coast; the walk on its way round; the
 * snowflake without a rest, the west coast with its own start; a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so the walk takes no time.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CoastlinePage, CoastlinePreview } from "./coastline-page";

const C = E.coastline;
const P = C.play;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
const n = (value: number) => formatNumber(value, 0, "en");
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (text: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""))).toContain(text);
const walk = () => screen.findByRole("img", { name: C.view_walk });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const done = (coast: string, steps: number, ruler: number, rest: number, length: number) =>
  fill(P.status.done, { coast, steps: n(steps), ruler: n(ruler), rest: n(rest), length: n(length) });
const HUNDRED = done(P.status.coasts.britain, 30, 100, 95, 3095);

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets the walk run on for so many frames of a tenth of a second. */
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

describe("the coast that keeps growing", () => {
  it("draws the walk, the chart and the trick, every equation explained", async () => {
    renderWithProviders(<CoastlinePage />);
    await walk();
    expect(screen.getByRole("img", { name: C.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    // The start, thirty strides and the rest's end, back at the start.
    expect(screen.getAllByTestId("leg")).toHaveLength(32);
    expect(screen.getAllByTestId("strides")).toHaveLength(3);
    says(HUNDRED);
  });

  it("finds more coast with half the stride, down to the shortest", async () => {
    renderWithProviders(<CoastlinePage />);
    await walk();
    press(P.halve);
    says(done(P.status.coasts.britain, 69, 50, 9, 3459));
    // Typed, not dragged: the track runs in logarithms.
    const field = screen.getByRole("textbox", { name: `${P.ruler} (km)` });
    fireEvent.change(field, { target: { value: "10" } });
    fireEvent.blur(field);
    says(done(P.status.coasts.britain, 530, 10, 10, 5310));
    expect(screen.getByRole("button", { name: P.halve })).toBeDisabled();
  });

  it("walks round the coast and says so", async () => {
    renderWithProviders(<CoastlinePage />);
    await walk();
    press(P.walk);
    await waitFor(() => says(fill(P.status.walking, { coast: P.status.coasts.britain })));
    expect(screen.getAllByTestId("leg").length).toBeLessThan(32);
    run(200);
    await waitFor(() => says(HUNDRED));
  });

  it("measures the other coasts, the west always from its own start", async () => {
    renderWithProviders(<CoastlinePage />);
    await walk();
    pick(P.shapes.west);
    says(done(P.status.coasts.west, 15, 100, 36, 1536));
    expect(screen.getByRole("slider", { name: P.start })).toBeDisabled();
    pick(P.shapes.circle);
    says(done(P.status.coasts.circle, 15, 100, 60, 1560));
  });

  it("sets up the snowflake's case, which leaves no rest", async () => {
    renderWithProviders(<CoastlinePage />);
    await walk();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    const values = { coast: P.status.coasts.snowflake, steps: "48", ruler: "60", length: n(2880) };
    await waitFor(() => says(fill(P.status.whole, values)));
  });

  it("previews the walk done, no controls", async () => {
    renderWithProviders(<CoastlinePreview paused />);
    expect(await walk()).toBeInTheDocument();
    expect(screen.getAllByTestId("leg")).toHaveLength(32);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
