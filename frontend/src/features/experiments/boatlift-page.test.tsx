/**
 * The boat lift's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the troughs alike with a boat in one of them; the boat lowered in behind shut
 * gates; water that helps, that does all the work and that hinders; a whole half-turn; a check case's "Set it up"; and
 * the preview. Its frames are the test's own.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BoatliftPage, BoatliftPreview } from "./boatlift-page";
import { useTried } from "./tried";

const B = E.boatlift;
const S = B.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (line: string) => waitFor(() => expect(status()).toContain(line));
const scene = () => screen.findByRole("img", { name: B.view_scene });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Where the chart's dot stands along the half-turn, in the chart's units. */
const dot = () => Number(screen.getByRole("img", { name: B.view_power }).querySelector("circle")?.getAttribute("cx"));

let frames: FrameRequestCallback[] = [];
let now = 0;
function passSeconds(seconds: number) {
  for (let k = 0; k < seconds * 20; k += 1) {
    now += 50;
    const due = frames;
    frames = [];
    act(() => due.forEach((frame) => frame(now)));
  }
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the boat that weighs nothing", () => {
  it("starts with a boat in one trough and both alike, every equation explained", async () => {
    renderWithProviders(<BoatliftPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [B.view_power, B.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(fill(S.equal, { load: "300.0", kwh: "1.50" }));
    setSlider(B.play.rising_t, "60");
    setSlider(B.play.sinking_t, "7");
    await says(fill(S.equal, { load: "300.0", kwh: "1.50" }));
  });

  it("weighs the boat once it is lowered in behind shut gates", async () => {
    renderWithProviders(<BoatliftPage />);
    await scene();
    pick(B.play.gates_shut);
    await says(fill(S.harder, { more: "20.0", kwh: "2.81" }));
    setSlider(B.play.sinking_t, "20");
    await says(fill(S.equal, { load: "320.0", kwh: "1.50" }));
  });

  it("is driven by a little more water in the sinking trough, and hindered by less", async () => {
    renderWithProviders(<BoatliftPage />);
    await scene();
    setSlider(B.play.extra, "5");
    await says(fill(S.helps, { more: "10.0", kwh: "0.85" }));
    setSlider(B.play.extra, "12");
    await says(fill(S.brakes, { more: "24.0", kwh: "0.07" }));
    setSlider(B.play.extra, "-3.7");
    await says(fill(S.harder, { more: "7.4", kwh: "1.98" }));
  });

  it("makes its half-turn and stops at the end of it", async () => {
    renderWithProviders(<BoatliftPage />);
    await scene();
    const start = dot();
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start again" })));
    passSeconds(4);
    expect(dot()).toBeGreaterThan(start);
    expect(dot()).toBeLessThan(326);
    passSeconds(8);
    expect(dot()).toBeCloseTo(326, 6);
  }, 180_000);

  it("sets up Peterborough's foot of water", async () => {
    renderWithProviders(<BoatliftPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(B.play.extra)).toMatch(/^30\.5/));
    expect(sliderText(B.play.height)).toMatch(/^19\.8/);
    await says(fill(S.brakes, { more: "130.8", kwh: "5.56" }));
  });

  it("previews the wheel, no controls", async () => {
    renderWithProviders(<BoatliftPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
