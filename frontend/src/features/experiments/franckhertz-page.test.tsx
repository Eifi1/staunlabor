/**
 * The page of Franck and Hertz's tube against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the tube, the curve and the trick, every equation explained; what is told at a voltage too
 * small, below a portion, just past it and further on; neon; the empty tube; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so the voltage stays where it is put.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FranckhertzPage, FranckhertzPreview } from "./franckhertz-page";

const X = E.franckhertz;
const S = X.play.status;
/** With plain blanks: the page sets a number and its unit with one that does not break. */
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
const status = () =>
  plain(
    screen
      .getAllByRole("status")
      .map((element) => element.textContent)
      .join(" "),
  );
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_tube });
const curve = () => screen.getByRole("img", { name: X.view_curve });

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

describe("Franck and Hertz's tube", () => {
  it("draws the tube, the curve and the trick, every equation explained, without a voltage at first", async () => {
    renderWithProviders(<FranckhertzPage />);
    expect(await scene()).toHaveTextContent(X.scene.wire);
    expect(curve()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(S.zero);
  });

  it("lets more and more arrive up to 4.9 volts, then almost none, then more again", async () => {
    renderWithProviders(<FranckhertzPage />);
    await scene();
    typeIn(X.play.volts, "V", "1");
    expect(status()).toContain(fill(S.weak, { volts: "1.0 V", hold: "1.5 V" }));
    typeIn(X.play.volts, "V", "4.8");
    expect(status()).toContain(fill(S.bounce, { volts: "4.8 V", step: "4.9 eV", share: "69" }));
    expect(curve()).not.toHaveTextContent("4.9");
    const first = { volts: "5.0 V", hold: "1.5 V", step: "4.9 eV", n: "1", left: "0.1 eV", share: "4" };
    typeIn(X.play.volts, "V", "5");
    expect(status()).toContain(fill(S.stuck, first));
    expect(curve()).toHaveTextContent("4.9");
    typeIn(X.play.volts, "V", "8");
    expect(status()).toContain(fill(S.again, { ...first, volts: "8.0 V", left: "3.1 eV", share: "52" }));
  });

  it("wants 18.7 volts with neon, and never drops in an empty tube", async () => {
    renderWithProviders(<FranckhertzPage />);
    await scene();
    typeIn(X.play.volts, "V", "18");
    choose(X.play.neon);
    expect(status()).toContain(fill(S.bounce, { volts: "18.0 V", step: "18.7 eV", share: "92" }));
    choose(X.play.empty);
    expect(status()).toContain(fill(S.empty, { volts: "18.0 V" }));
    expect(screen.queryByRole("textbox", { name: `${X.play.way} (mm)` })).not.toBeInTheDocument();
  });

  it("sets up the check cases, each with its gas and its voltage", async () => {
    renderWithProviders(<FranckhertzPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(screen.getByRole("radio", { name: X.play.neon })).toBeChecked();
    expect(sliderText(X.play.volts)).toMatch(/^37\.4\b/);
    act(() => fireEvent.click(buttons[1]));
    expect(screen.getByRole("radio", { name: X.play.mercury })).toBeChecked();
    expect(curve()).toHaveTextContent("39.2");
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(X.play.way)).toMatch(/^0\.5/);
    expect(status()).toContain("26");
  });

  it("previews the tube with its bands of light, no controls", async () => {
    renderWithProviders(<FranckhertzPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
