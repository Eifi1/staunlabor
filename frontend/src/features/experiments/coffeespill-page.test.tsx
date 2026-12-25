/**
 * The page of why coffee spills against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the drawings, every equation explained; the mug that spills at the fifth step, the buttons that keep it dry and the
 * bowl the steps themselves spill; a start that alone does it; a check case's "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so nobody walks before being let go.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CoffeespillPage, CoffeespillPreview } from "./coffeespill-page";

const X = E.coffeespill;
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
const scene = () => screen.findByRole("img", { name: X.view_scene });
const mugSpills = `${fill(S.spills, { step: "5", s: "2.6" })} ${fill(S.second, { beat: "3.4", own: "3.3" })}`;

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

describe("why coffee spills", () => {
  it("draws the cup, both charts and the trick, every equation explained, and spills at the fifth step", async () => {
    renderWithProviders(<CoffeespillPage />);
    await scene();
    for (const name of [X.view_wave, X.view_pace, X.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(9);
    expect(status()).toContain(mugSpills);
  });

  it("stays dry in a narrow cup, under foam and without the second beat, and the mug brings the start back", async () => {
    renderWithProviders(<CoffeespillPage />);
    await scene();
    for (const [button, most] of [
      [X.play.set_narrow, "3.3"],
      [X.play.set_foam, "6.1"],
      [X.play.set_smooth, "2.7"],
    ]) {
      press(button);
      expect(status()).toContain(fill(S.dry, { most, rim: "15" }));
    }
    press(X.play.set_mug);
    expect(status()).toContain(mugSpills);
  });

  it("spills a wide bowl by the steps themselves", async () => {
    renderWithProviders(<CoffeespillPage />);
    await scene();
    press(X.play.set_bowl);
    expect(sliderText(X.play.across)).toMatch(/^25\.0\b/);
    expect(status()).toContain(fill(S.steps, { beat: "1.7", own: "1.7" }));
  });

  it("stays dry at a slower pace, and at the fastest only the start spills it", async () => {
    renderWithProviders(<CoffeespillPage />);
    await scene();
    typeIn(`${X.play.pace} (1/s)`, "1.4");
    expect(status()).toContain(fill(S.dry, { most: "4.2", rim: "15" }));
    typeIn(`${X.play.pace} (1/s)`, "2.5");
    expect(status()).toContain(fill(S.start, { most: "11.7" }));
  });

  it("sets up the flat bowl of its check", async () => {
    renderWithProviders(<CoffeespillPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(X.play.across)).toMatch(/^20\.0\b/);
    expect(sliderText(X.play.depth)).toMatch(/^4\.0\b/);
  });

  it("previews the carried mug, no controls", async () => {
    renderWithProviders(<CoffeespillPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
