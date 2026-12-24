/**
 * The page of the helper with only two hands against a mocked engine whose
 * answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; little sugar at the start; twice the sugar worth less and
 * less until the page says so; the fructose in the way; the check cases' "Set
 * it up"; the count while the helpers work; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the clock stands until
 * Start is pressed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EnzymePage, EnzymePreview } from "./enzyme-page";

const X = E.enzyme;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const said = (key: keyof typeof X.play.status, values: Record<string, string>) => fill(X.play.status[key], values);
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes("%"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const helpers = () => screen.findByRole("img", { name: X.view_helpers });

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

describe("the helper with only two hands", () => {
  it("draws the helpers, the curve, the times and the jars, every equation explained, little sugar at first", async () => {
    renderWithProviders(<EnzymePage />);
    await helpers();
    for (const name of [X.view_rate, X.view_time, X.view_jar]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Six in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(sliderText(X.play.sugar)).toMatch(/^2\.0\b/);
    expect(status()).toBe(`${said("alone", { busy: "11", empty: "89" })} ${said("more", { gain: "1.81" })}`);
    expect(screen.getByText(X.sweet.numbers)).toBeInTheDocument();
  });

  it("gains less with every doubling, until the page says more sugar hardly helps", async () => {
    renderWithProviders(<EnzymePage />);
    await helpers();
    const gains = ["1.68", "1.51", "1.34", "1.21"];
    for (const gain of gains) {
      press(X.play.double);
      await waitFor(() => expect(status()).toContain(said("more", { gain })));
    }
    for (let k = 0; k < 3; k++) press(X.play.double);
    await waitFor(() => expect(sliderText(X.play.sugar)).toMatch(/^256\.0\b/));
    expect(status()).toBe(`${said("alone", { busy: "94", empty: "6" })} ${said("full", { gain: "1.03" })}`);
    press(X.play.double);
    await waitFor(() => expect(screen.getByRole("button", { name: X.play.double })).toBeDisabled());
    press(X.play.halve);
    await waitFor(() => expect(sliderText(X.play.sugar)).toMatch(/^256\.0\b/));
  });

  it("lets fructose take hands from the sugar", async () => {
    renderWithProviders(<EnzymePage />);
    await helpers();
    setSlider(X.play.fructose, "58.8");
    await waitFor(() =>
      expect(status()).toBe(
        `${said("rival", { busy: "6", blocked: "47", empty: "47" })} ${said("more", { gain: "1.89" })}`,
      ),
    );
  });

  it("sets up the check cases: a third with fructose, the 24 helpers that are counted", async () => {
    renderWithProviders(<EnzymePage />);
    await helpers();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(X.play.fructose)).toMatch(/^58\.8\b/));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(X.play.helpers)).toMatch(/^24\b/));
    expect(sliderText(X.play.fructose)).toMatch(/^0\.0\b/);
    expect(status()).toContain(said("alone", { busy: "50", empty: "50" }));
  });

  it("counts what the helpers split once they are set to work", async () => {
    renderWithProviders(<EnzymePage />);
    await helpers();
    for (let k = 0; k < 7; k++) press(X.play.double);
    expect(screen.getByText(fill(X.scene.split, { n: "0" }))).toBeInTheDocument();
    press("Start");
    await waitFor(() => expect(screen.queryByText(fill(X.scene.split, { n: "0" }))).not.toBeInTheDocument(), {
      timeout: 60_000,
    });
  }, 180_000);

  it("previews the helpers at work, no controls", async () => {
    renderWithProviders(<EnzymePreview paused />);
    expect(await helpers()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
