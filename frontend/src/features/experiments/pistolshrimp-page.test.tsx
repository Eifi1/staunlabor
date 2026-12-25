/**
 * The page of the shrimp with the bang against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the buttons' snaps and what is said of them; the
 * check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so a snap is over at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PistolshrimpPage, PistolshrimpPreview } from "./pistolshrimp-page";

const X = E.pistolshrimp;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_snap });
const BANG = fill(S.bang, { largest: "3.63", fall: "337", lasts: "981" });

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

describe("the shrimp with the bang", () => {
  it("draws the snap, its three curves, the trick and the levels, every equation explained", async () => {
    renderWithProviders(<PistolshrimpPage />);
    await scene();
    for (const label of [X.view_strips, X.view_focus, X.view_levels]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(BANG);
    expect(screen.getByText(X.scene.bang)).toBeInTheDocument();
  });

  it("stays quiet where the jet is too slow, the water too deep or the bubble too small", async () => {
    renderWithProviders(<PistolshrimpPage />);
    await scene();
    press(X.play.slow);
    expect(status()).toContain(fill(S.none, { lowest: "28.0", vapour: "2" }));
    expect(screen.queryByText(X.scene.bang)).not.toBeInTheDocument();
    press(X.play.deep);
    expect(status()).toContain(
      `${fill(S.none, { lowest: "26.6", vapour: "2" })} ${fill(S.too_deep, { deepest: "12.49" })}`,
    );
    press(X.play.page);
    expect(status()).toContain(BANG);
    // At 14 m/s the jet comes down to the vapour pressure, no further.
    typeIn(`${X.play.speed} (m/s)`, "14");
    expect(status()).toContain(fill(S.none, { lowest: "2.0", vapour: "2" }));
  });

  it("sets up the jet of 25 m/s", async () => {
    renderWithProviders(<PistolshrimpPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(X.play.speed)).toMatch(/^25\b/);
    expect(status()).toContain(fill(S.bang, { largest: "5.93", fall: "548", lasts: "1,425" }));
  });

  it("previews the snap, no controls", async () => {
    renderWithProviders(<PistolshrimpPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
