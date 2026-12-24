/**
 * The page of the shot that came back against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the drawings, every equation explained; the shot aimed
 * nearer until it comes back; the charge spread out, and nothing comes back; the ball made
 * smaller; the bursts at the leaf, kept while only the aim changes; the check cases' "Set it
 * up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so every shot's path stands at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GoldfoilPage, GoldfoilPreview } from "./goldfoil-page";

const X = E.goldfoil;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const said = (key: keyof typeof X.play.status, values: Record<string, string>) => fill(X.play.status[key], values);
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes("fm"))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
const ring = () => screen.getByRole("img", { name: X.view_ring });
const BURST = fill(X.play.burst, { shots: "100,000" });
const FIRST = said("turned", { aim: "30", angle: "52.4", near: "48" });
const FIRST_BURST = said("leaf", { shots: "100,000", turned: "215", back: "2" });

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

describe("the shot that came back", () => {
  it("draws the nucleus, the screen, the counts and the hill, every equation explained", async () => {
    renderWithProviders(<GoldfoilPage />);
    const view = await scene();
    expect(view.querySelectorAll("polyline")).toHaveLength(15);
    for (const name of [X.view_ring, X.view_counts, X.view_hill]) {
      expect(screen.getByLabelText(name)).toBeInTheDocument();
    }
    // The counts stand in the background, folded at first. Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(FIRST);
  });

  it("brings a shot back once it is aimed near enough, and turns it to either side alike", async () => {
    renderWithProviders(<GoldfoilPage />);
    await scene();
    setSlider(X.play.aim, "15");
    await waitFor(() => expect(status()).toBe(said("turned", { aim: "15", angle: "89.1", near: "36" })));
    setSlider(X.play.aim, "14");
    await waitFor(() => expect(status()).toBe(said("back", { aim: "14", angle: "93.1", near: "35" })));
    setSlider(X.play.aim, "-14");
    await waitFor(() => expect(status()).toBe(said("back", { aim: "14", angle: "93.1", near: "35" })));
    setSlider(X.play.aim, "0");
    await waitFor(() => expect(status()).toBe(said("back", { aim: "0", angle: "180.0", near: "30" })));
    press(X.play.fire);
    expect(status()).toBe(said("back", { aim: "0", angle: "180.0", near: "30" }));
  });

  it("lets everything through once the charge fills the atom, and from a ball of 44 fm throws back", async () => {
    renderWithProviders(<GoldfoilPage />);
    await scene();
    setSlider(X.play.aim, "0");
    pick(X.play.charges.atom);
    await waitFor(() => expect(status()).toBe(said("straight", { aim: "0" })));
    expect(screen.getByText(X.scene.whole)).toBeInTheDocument();
    expect(screen.getByText(X.play.nobody)).toBeInTheDocument();
    press(BURST);
    await waitFor(() => expect(status()).toContain(said("leaf_none", { shots: "100,000" })));
    expect(screen.queryByRole("slider", { name: X.play.ball })).not.toBeInTheDocument();
    pick(X.play.charges.ball);
    setSlider(X.play.ball, "45");
    await waitFor(() => expect(status()).toBe(said("straight", { aim: "0" })));
    setSlider(X.play.ball, "44");
    await waitFor(() => expect(status()).toContain(said("back", { aim: "0", angle: "180.0", near: "6" })));
  });

  it("counts the bursts at the leaf, keeps them for another aim and clears them for another leaf", async () => {
    renderWithProviders(<GoldfoilPage />);
    await scene();
    press(BURST);
    await waitFor(() => expect(status()).toBe(`${FIRST} ${FIRST_BURST}`));
    expect(ring().querySelectorAll('circle[r="4"]')).toHaveLength(2);
    expect(ring().querySelectorAll('circle[r="1.5"]')).toHaveLength(213);
    setSlider(X.play.aim, "-30");
    await waitFor(() => expect(sliderText(X.play.aim)).toMatch(/30/));
    expect(status()).toBe(`${FIRST} ${FIRST_BURST}`);
    press(BURST);
    await waitFor(() => expect(status()).toContain(said("leaf", { shots: "200,000", turned: "419", back: "3" })));
    press(X.play.clear);
    await waitFor(() => expect(status()).toBe(FIRST));
    press(BURST);
    setSlider(X.play.thickness, "0.8");
    await waitFor(() => expect(status()).toBe(FIRST));
    pick(X.play.silver);
    await waitFor(() => expect(status()).not.toBe(FIRST));
    setSlider(X.play.energy, "5.5");
    await waitFor(() => expect(sliderText(X.play.energy)).toMatch(/^5\.5\b/));
  });

  it("sets up the check cases: Rutherford's quarter of b, the spread-out atom, the ball", async () => {
    renderWithProviders(<GoldfoilPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(status()).toBe(said("back", { aim: "7.4", angle: "126.9", near: "31" })));
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(screen.getByRole("radio", { name: X.play.charges.atom })).toBeChecked());
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(X.play.ball)).toMatch(/^44\b/));
    expect(status()).toContain(said("back", { aim: "0", angle: "180.0", near: "6" }));
  });

  it("previews one shot after the other, no controls", async () => {
    renderWithProviders(<GoldfoilPreview paused />);
    expect((await scene()).querySelectorAll("polyline")).toHaveLength(15);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
