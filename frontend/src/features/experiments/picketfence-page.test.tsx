/**
 * The fence that sings back, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the fence
 * from above, the chart and the trick's drawing, every equation explained; every line of the status after a clap with a setting that
 * gives it; the two places' buttons; Oppel's railing by "Set it up"; the sound off until switched on; the preview.
 *
 * The clap is read for a reader who asked for reduced motion, for whom it goes straight to its end, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PicketfencePage, PicketfencePreview } from "./picketfence-page";

const X = E.picketfence;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string>) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as a reader's browser who asked for reduced motion.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the fence that sings back", () => {
  it("draws the fence, the echo and the trick, every equation explained, and says when the echoes come", async () => {
    renderWithProviders(<PicketfencePage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.ready, { first: "17.5", last: "88.3", pickets: "100" });
  });

  it("claps, and the tone falls from beyond hearing to 1167 Hz", async () => {
    renderWithProviders(<PicketfencePage />);
    await scene();
    press(P.clap);
    says(P.status.done_high, { pickets: "100", to: "1,167", span: "70.8" });
    // A change to the place: nothing clapped yet.
    setSlider(P.distance_m, 1);
    says(P.status.ready, { first: "5.8", last: "86.8", pickets: "100" });
    press(P.clap);
    says(P.status.done, { pickets: "100", from: "15,330", to: "1,146", span: "81.0" });
  });

  it("holds one note in the fence's own line, and goes back in front of it", async () => {
    renderWithProviders(<PicketfencePage />);
    await scene();
    press(P.places.line);
    expect(sliderText(P.distance_m)).toMatch(/^0(\.0)?\b/);
    press(P.clap);
    says(P.status.done_steady, { pickets: "100", to: "1,143" });
    press(P.places.front);
    says(P.status.ready, { first: "17.5", last: "88.3", pickets: "100" });
  });

  it("says when no tone can be heard", async () => {
    renderWithProviders(<PicketfencePage />);
    await scene();
    setSlider(P.distance_m, 30);
    // The pickets' track is logarithmic: the number is typed.
    const field = screen.getByRole("textbox", { name: P.pickets });
    act(() => {
      fireEvent.change(field, { target: { value: "2" } });
      fireEvent.blur(field);
    });
    press(P.clap);
    says(P.status.done_unheard, { pickets: "2" });
  });

  it("keeps the first picket half a metre off", async () => {
    renderWithProviders(<PicketfencePage />);
    await scene();
    setSlider(P.distance_m, 0);
    expect(sliderText(P.beside_m)).toMatch(/^0\.5\b/);
  });

  it("sets up Oppel's railing of 1177 bars", async () => {
    renderWithProviders(<PicketfencePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    says(P.status.ready, { first: "116.0", last: "1,041.2", pickets: "1,177" });
    expect(sliderText(P.distance_m)).toMatch(/^19\.9\b/);
  });

  it("keeps the sound off until it is switched on", async () => {
    renderWithProviders(<PicketfencePage />);
    await scene();
    expect(screen.getByRole("switch", { name: E.play.sound })).not.toBeChecked();
  });

  it("previews the clap and its echoes, no controls", async () => {
    renderWithProviders(<PicketfencePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
