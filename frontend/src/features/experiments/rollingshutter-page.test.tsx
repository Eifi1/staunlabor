/**
 * The stripe across the screen, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * film, the light over time and the trick, every equation explained; stripes that climb, sink, stand, jump and vanish; the lamp and
 * its slowed film; the film running and paused; a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so a second of film takes no time.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RollingshutterPage, RollingshutterPreview } from "./rollingshutter-page";

const S = E.rollingshutter;
const P = S.play;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (text: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""))).toContain(text);
const film = () => screen.findByRole("img", { name: plain(S.view_film) });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const shades = () => screen.getAllByTestId("line").map((line) => line.getAttribute("opacity"));

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets the film run for so many frames of a tenth of a second. */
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

describe("the stripe across the screen", () => {
  it("draws the film, the light over time and the trick, every equation explained", async () => {
    renderWithProviders(<RollingshutterPage />);
    await film();
    // The film's lines and, beside the light over time, the same lines again.
    expect(screen.getAllByTestId("line")).toHaveLength(240);
    expect(screen.getAllByTestId("open")).toHaveLength(2);
    expect(screen.getByRole("img", { name: plain(S.view_time) })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: plain(S.view_trick) })).toBeInTheDocument();
    // Four in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(13);
    says(fill(P.status.up, { passes: "0.50", dark: "56" }));
    expect(screen.getByText(P.real_time)).toBeInTheDocument();
  });

  it("lets the stripes sink, stand, jump and be fewer than one", async () => {
    renderWithProviders(<RollingshutterPage />);
    await film();
    setSlider(P.light_hz, "179.5");
    says(fill(P.status.down, { passes: "0.50", dark: "56" }));
    setSlider(P.light_hz, "180");
    says(fill(P.status.still, { whole: "6", dark: "56" }));
    choose("24");
    says(plain(P.status.half));
    choose("30");
    setSlider(P.readout, "2");
    says(plain(P.status.part_still));
    setSlider(P.light_hz, "181");
    says(fill(P.status.part, { passes: "1.00" }));
  });

  it("ends the stripes with an exposure of one whole period", async () => {
    renderWithProviders(<RollingshutterPage />);
    await film();
    expect(new Set(shades()).size).toBeGreaterThan(5);
    press(P.clean);
    says(fill(P.status.none, { periods: "1.00" }));
    shades().forEach((shade) => expect(Number(shade)).toBeCloseTo(0, 6));
  });

  it("films a lamp on the mains, slowed so that nothing flashes, and has no time lit to set", async () => {
    renderWithProviders(<RollingshutterPage />);
    await film();
    choose(P.lights.lamp);
    says(fill(P.status.up, { passes: "10.00", dark: "86" }));
    expect(screen.getByText(fill(P.slowed, { times: "4" }))).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: P.duty })).toBeDisabled();
    choose("25");
    says(fill(P.status.still, { whole: "4", dark: "86" }));
  });

  it("runs the film and pauses it", async () => {
    renderWithProviders(<RollingshutterPage />);
    await film();
    const before = shades();
    run(8);
    await waitFor(() => expect(shades()).not.toEqual(before));
    press("Pause");
    const paused = shades();
    run(8);
    expect(shades()).toEqual(paused);
  });

  it("goes back to the first picture and rests there while the light is changed", async () => {
    renderWithProviders(<RollingshutterPage />);
    await film();
    const first = shades();
    run(8);
    await waitFor(() => expect(shades()).not.toEqual(first));
    setSlider(P.light_hz, "180.6");
    const rests = shades();
    run(2);
    expect(shades()).toEqual(rests);
    // The first picture again, its stripes hardly moved by a tenth of a hertz.
    rests.forEach((shade, line) => expect(Math.abs(Number(shade) - Number(first[line]))).toBeLessThan(0.05));
    run(12);
    await waitFor(() => expect(shades()).not.toEqual(rests));
  });

  it("sets up a case", async () => {
    renderWithProviders(<RollingshutterPage />);
    await film();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => says(fill(P.status.none, { periods: "1.00" })));
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => says(fill(P.status.still, { whole: "4", dark: "86" })));
  });

  it("previews the film, no controls", async () => {
    renderWithProviders(<RollingshutterPreview paused />);
    expect(await film()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
