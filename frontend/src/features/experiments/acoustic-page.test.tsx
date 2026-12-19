/**
 * Floating in sound's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the scene and the trick's chart, every
 * equation explained; ten foam beads floating 55 µm under their nodes at the
 * start; a water drop falling at the same level and floating at "Just enough",
 * 155.8 dB, a millimetre under its node; a bead too large for half a
 * wavelength, and one past Gor'kov's tenth; the check cases' "Set it up"; and
 * the preview. No sound: the page plays none.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AcousticPage, AcousticPreview } from "./acoustic-page";
import { useTried } from "./tried";

const A = E.acoustic;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play's line under the controls: whether and where the beads float. */
const status = () =>
  screen
    .getAllByRole("status")
    .find((element) => element.textContent?.includes("mm") || element.textContent?.includes("dB"))?.textContent;
const scene = () => screen.findByRole("img", { name: A.view_scene });
const choose = (value: string) =>
  act(() => fireEvent.change(screen.getByRole("combobox", { name: A.play.material }), { target: { value } }));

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

describe("floating in sound", () => {
  it("draws the column and the trick, every equation explained, ten foam beads floating at first", async () => {
    renderWithProviders(<AcousticPage />);
    await scene();
    expect(screen.getByRole("img", { name: A.view_trick })).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(fill(A.play.status.floats, { n: "10", sag: "55", spacing: "4.29", carry: "12.3" }));
    expect(sliderText(A.play.level)).toMatch(/^150\.0\b/);
    expect(screen.getByText(A.model.threshold_numbers)).toBeInTheDocument();
    expect(screen.getByText(A.sweet.numbers)).toBeInTheDocument();
    // Nothing is held: "Just enough" sets the page's answer.
    expect(screen.queryByRole("button", { name: E.frame.show })).not.toBeInTheDocument();
  });

  it("lets a water drop fall at 150 dB and floats it at just enough, 155.8 dB, a millimetre under its node", async () => {
    renderWithProviders(<AcousticPage />);
    await scene();
    choose("water");
    await waitFor(() => expect(status()).toBe(fill(A.play.status.falls, { share: "26", db: "155.8" })));
    act(() => fireEvent.click(screen.getByRole("button", { name: A.play.enough })));
    await waitFor(() => expect(sliderText(A.play.level)).toMatch(/^155\.8\b/));
    expect(status()).toBe(fill(A.play.status.floats, { n: "9", sag: "1,047", spacing: "4.29", carry: "1.0" }));
  });

  it("drops a bead larger than half a wavelength, and says Gor'kov is rough past a tenth", async () => {
    renderWithProviders(<AcousticPage />);
    await scene();
    setSlider(A.play.diameter, "5");
    await waitFor(() => expect(status()).toBe(fill(A.play.status.too_big, { d: "5.0", half: "4.29" })));
    expect(screen.getByRole("button", { name: A.play.enough })).toBeDisabled();
    setSlider(A.play.diameter, "2");
    const floats = fill(A.play.status.floats, { n: "8", sag: "55", spacing: "4.29", carry: "12.3" });
    await waitFor(() => expect(status()).toBe(`${floats} ${A.play.status.rough}`));
  });

  it("sets up the review's water drop at 20 kHz and the water drop's sag at 170 dB", async () => {
    renderWithProviders(<AcousticPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toBe(fill(A.play.status.falls, { share: "13", db: "158.8" })));
    expect(sliderText(A.play.frequency)).toMatch(/^20\.0\b/);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() =>
      expect(status()).toBe(fill(A.play.status.floats, { n: "10", sag: "26", spacing: "4.29", carry: "26.3" })),
    );
  });

  it("previews the beads in their wave, no controls", async () => {
    renderWithProviders(<AcousticPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
