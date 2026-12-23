/**
 * The gears' page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained, the
 * curved teeth's still crossing and the pegs' wandering one, other numbers of
 * teeth, the position by hand, the check cases' "Set it up", the run and the
 * preview. Read mostly for a reader who asked for reduced motion, for whom the
 * wheels stand still at first.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GearsPage, GearsPreview } from "./gears-page";
import { useTried } from "./tried";

const G = E.gears;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const pair = () => screen.findByRole("img", { name: G.view_pair });
const crossing = () => screen.getByTestId("crossing").getAttribute("cx");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const curved = (values: Record<string, string>) => fill(G.play.status.involute, values);
const pegs = (values: Record<string, string>) => fill(G.play.status.pegs, values);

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

describe("the gears", () => {
  it("draws the pair, the close-up, the speed and the string, every equation explained", async () => {
    renderWithProviders(<GearsPage />);
    await pair();
    for (const name of [G.view_close, G.view_chart, G.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Six in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(curved({ z1: "18", z2: "36", speed: "0.50", torque: "2.00" }));
  });

  it("keeps the crossing still with curved teeth and lets it wander with pegs", async () => {
    renderWithProviders(<GearsPage />);
    await pair();
    const still = crossing();
    setSlider(G.play.passed, "0.4");
    await waitFor(() => expect(sliderText(G.play.passed)).toMatch(/^0\.40/));
    expect(crossing()).toBe(still);
    pick(G.play.pegs);
    await waitFor(() => expect(crossing()).not.toBe(still));
    expect(status()).toContain(pegs({ z1: "18", z2: "36", speed: "0.50", slow: "97.1", fast: "103.3" }));
    expect(screen.getAllByTestId("contact")).toHaveLength(1);
  });

  it("takes other numbers of teeth: 37 instead of 36 lets every tooth meet every other", async () => {
    renderWithProviders(<GearsPage />);
    await pair();
    setSlider(G.play.teeth_2, "37");
    await waitFor(() => expect(status()).toContain(curved({ z1: "18", z2: "37", speed: "0.49", torque: "2.06" })));
    expect(screen.getByText(fill(G.play.partners_note, { z2: "37" }))).toBeInTheDocument();
  });

  it("sets up the check cases: 17 on 51 teeth, and the pegs a quarter tooth on", async () => {
    renderWithProviders(<GearsPage />);
    await pair();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toContain(curved({ z1: "17", z2: "51", speed: "0.33", torque: "3.00" })));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() =>
      expect(status()).toContain(pegs({ z1: "18", z2: "36", speed: "0.50", slow: "97.1", fast: "103.3" })),
    );
    expect(sliderText(G.play.passed)).toMatch(/^0\.25/);
  });

  it("turns when run, and restarts from the page's pair", { timeout: 180_000 }, async () => {
    renderWithProviders(<GearsPage />);
    await pair();
    act(() => fireEvent.click(screen.getByRole("button", { name: "Run" })));
    await waitFor(() => expect(sliderText(G.play.passed)).not.toMatch(/^0\.00/), { timeout: 60_000 });
    act(() => fireEvent.click(screen.getByRole("button", { name: "Pause" })));
    setSlider(G.play.teeth_1, "40");
    await waitFor(() => expect(sliderText(G.play.teeth_1)).toMatch(/^40\b/));
    act(() => fireEvent.click(screen.getByRole("button", { name: "Start again" })));
    await waitFor(() => expect(sliderText(G.play.teeth_1)).toMatch(/^18\b/));
    expect(sliderText(G.play.passed)).toMatch(/^0\.00/);
  });

  it("previews the turning pair, no controls", async () => {
    renderWithProviders(<GearsPreview paused />);
    expect(await pair()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
