/**
 * The seismometer's page against the engine's defaults (`src/test/experiments.ts`): the four drawings, every equation
 * explained; the pen true over a fast floor, too small over a slow one, off its paper at the mass's own period; the jerk
 * that takes the floor into the hand; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion: the strip is written when the page opens, and no frame has to be
 * waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SeismometerPage, SeismometerPreview } from "./seismometer-page";
import { useTried } from "./tried";

const T = E.seismometer;
const S = T.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const says = (text: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(text));
/** Types the floor's beat: its slider is logarithmic, so the track's own number is not the beat. */
const typeBeat = (value: string) => {
  const box = screen.getByRole("textbox", { name: `${T.play.ground} (s)` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: T.view_scene });

beforeEach(() => {
  useTried.getState().forget();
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

describe("the mass that stays put", () => {
  it("draws the instrument, the strip and both charts, every equation explained, the pen true", async () => {
    renderWithProviders(<SeismometerPage />);
    expect(await scene()).toBeInTheDocument();
    for (const name of [T.view_strip, T.view_chart, T.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(S.true, { written: "5.0", floor: "5.0", mass: "0.70" }));
  });

  it("takes the mass along over a slow floor, and off the paper at its own period without much damping", async () => {
    renderWithProviders(<SeismometerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await says(fill(S.less, { written: "0.025", floor: "10.0", mass: "10.0" }));
    act(() => fireEvent.click(buttons[2]));
    await says(fill(S.more, { written: "10.0", floor: "1.0", mass: "10.0" }));
    setSlider(T.play.amplitude, "5");
    await says(fill(S.off, { written: "50.0", floor: "5.0", mass: "50.2" }));
  });

  it("does not call a line true that is as large as the floor's way but shifted in time", async () => {
    renderWithProviders(<SeismometerPage />);
    await scene();
    typeBeat("5");
    setSlider(T.play.damping, "50");
    await says(fill(S.late, { written: "5.0", floor: "5.0", mass: "7.1" }));
    typeBeat("7");
    setSlider(T.play.damping, "5");
    await says(fill(S.late, { written: "5.2", floor: "5.0", mass: "10.1" }));
  });

  it("gives the floor to the hand with a jerk, and back to its swing", async () => {
    renderWithProviders(<SeismometerPage />);
    await scene();
    expect(screen.queryByRole("slider", { name: T.play.height })).not.toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("button", { name: T.play.jerk })));
    await says(S.hand);
    expect(sliderText(T.play.height)).toMatch(/^5\.0/);
    expect(screen.queryByRole("slider", { name: T.play.ground })).not.toBeInTheDocument();
    act(() => fireEvent.click(screen.getByRole("button", { name: T.play.jerk })));
    await waitFor(() => expect(sliderText(T.play.height)).toMatch(/^0\.0/));
    act(() => fireEvent.click(screen.getByRole("radio", { name: T.play.wave })));
    await says(fill(S.true, { written: "5.0", floor: "5.0", mass: "0.70" }));
  });

  it("sets up the jerk's case: the floor 5 mm higher, the pen back at its line", async () => {
    renderWithProviders(<SeismometerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    act(() => fireEvent.click(buttons[4]));
    await says(S.hand);
    expect(screen.getByTestId("floor-way")).toHaveTextContent(fill(T.scene.floor, { mm: "5.0" }));
    expect(screen.getByTestId("mass-way")).toHaveTextContent(fill(T.scene.mass, { mm: "5.0" }));
    expect(sliderText(T.play.damping)).toMatch(/^71/);
  });

  it("previews the instrument on its floor, no controls", async () => {
    renderWithProviders(<SeismometerPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
