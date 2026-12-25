/**
 * The star's cover, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * shadow, its record and the trick, every equation explained; wrong clocks that leave the size alone; one observer who knows
 * little, two who see nothing; the shadow passing; the stone of two lumps; a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so the shadow's way takes no time.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { StarcoverPage, StarcoverPreview } from "./starcover-page";

const S = E.starcover;
const P = S.play;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (text: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""))).toContain(text);
const shadow = () => screen.findByRole("img", { name: S.view_shadow });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const SIZED = fill(P.status.sized, { hits: "10", of: "20", km: "83.4", real: "83.7" });

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets the shadow run on for so many frames of a tenth of a second. */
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

describe("a shadow shows the shape", () => {
  it("draws the shadow, the record and the trick, every equation explained, and sizes the stone", async () => {
    renderWithProviders(<StarcoverPage />);
    await shadow();
    expect(screen.getByRole("img", { name: S.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getAllByTestId("observer")).toHaveLength(20);
    // Ten in the record, and ten in each half of the trick.
    expect(screen.getAllByTestId("chord")).toHaveLength(30);
    says(SIZED);
    expect(screen.queryByTestId("outline")).not.toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("switch", { name: P.outline })));
    expect(screen.getByTestId("outline")).toBeInTheDocument();
  });

  it("finds the same size with wrong clocks, and draws them anew", async () => {
    renderWithProviders(<StarcoverPage />);
    await shadow();
    expect(screen.getByRole("button", { name: P.redraw })).toBeDisabled();
    setSlider(P.clock, "1");
    says(`${SIZED} ${plain(P.status.clock)}`);
    const place = () => screen.getAllByTestId("chord")[0].getAttribute("x");
    const before = place();
    press(P.redraw);
    expect(place()).not.toBe(before);
    says(`${SIZED} ${plain(P.status.clock)}`);
  });

  it("knows little from one observer, and nothing when the shadow goes between two", async () => {
    renderWithProviders(<StarcoverPage />);
    await shadow();
    setSlider(P.count, "1");
    says(fill(P.status.one, { time: "4.45", km: "89.1" }));
    setSlider(P.count, "2");
    setSlider(P.tilt, "0");
    says(plain(P.status.none));
  });

  it("says that the pressing lost the time when the shadow did pass over the only observer", async () => {
    renderWithProviders(<StarcoverPage />);
    await shadow();
    setSlider(P.count, "1");
    setSlider(P.length, "10");
    setSlider(P.speed, "30");
    setSlider(P.press, "0.5");
    // The third draw from the page's seed ends before it begins (the engine's test has the same one).
    press(P.redraw);
    press(P.redraw);
    says(plain(P.status.lost));
  });

  it("lets the shadow pass over the observers", async () => {
    renderWithProviders(<StarcoverPage />);
    await shadow();
    press(P.pass);
    await waitFor(() => says(plain(P.status.passing)));
    run(200);
    await waitFor(() => says(SIZED));
  });

  it("has a stone of two lumps, without a width of its own, and sets up a case", async () => {
    renderWithProviders(<StarcoverPage />);
    await shadow();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.shapes.twin })));
    expect(screen.queryByRole("slider", { name: P.ratio })).not.toBeInTheDocument();
    says(fill(P.status.sized, { hits: "10", of: "20", km: "72.2", real: "72.6" }));
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => says(fill(P.status.sized, { hits: "20", of: "40", km: "54.8", real: "54.7" })));
  });

  it("previews the shadow gone by with the outline, no controls", async () => {
    renderWithProviders(<StarcoverPreview paused />);
    expect(await shadow()).toBeInTheDocument();
    expect(screen.getByTestId("outline")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
