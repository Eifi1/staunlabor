/**
 * The washboard's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the four views and every equation explained; ripples
 * rising pass by pass until the blade takes off; the same road smoothed by a slower
 * blade; a heavier blade's higher limit; the check cases' "Set it up"; the time-lapse;
 * and the preview.
 *
 * All but the time-lapse is read for a reader who asked for reduced motion, for whom
 * nothing moves until a button is pressed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { WashboardPage, WashboardPreview } from "./washboard-page";

const W = E.washboard;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((all, [key, value]) => all.replace(`{{${key}}}`, value), text);
/** The play's line under the controls: what the blade makes of the road. */
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: W.view_scene });
const calm = (query: string) => ({
  matches: query === "(prefers-reduced-motion: reduce)",
  media: query,
  onchange: null,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
  dispatchEvent: () => false,
});

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  vi.stubGlobal("matchMedia", calm);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the washboard road", () => {
  it("draws its four views, every equation explained, on a road fresh from the grader", async () => {
    renderWithProviders(<WashboardPage />);
    await scene();
    for (const name of [W.view_history, W.view_chart, W.view_trick]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Six in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(W.play.status.fresh_fast, { height: "2.3", limit: "0.89" }));
    expect(screen.getByText(`${W.trick.path} × 1.05`)).toBeInTheDocument();
    expect(screen.getByText(`${W.trick.path} × 1.22`)).toBeInTheDocument();
    expect(screen.getByText(`${W.trick.left} × 0.94`)).toBeInTheDocument();
    expect(screen.getByText(`${W.trick.left} × 1.09`)).toBeInTheDocument();
  });

  it("raises ripples until the blade takes off after 33 passes, and smooths them below the limit", async () => {
    renderWithProviders(<WashboardPage />);
    await scene();
    press(W.play.one);
    expect(status().join()).toContain("9.4 %");
    for (let i = 0; i < 4; i += 1) press(W.play.ten);
    await waitFor(() => expect(status()).toContain(fill(W.play.status.leaves, { n: "33", height: "12.7" })));
    expect(screen.getByRole("button", { name: W.play.ten })).toBeDisabled();
    press(W.play.below);
    expect(sliderText(W.play.speed)).toMatch(/^0\.6/);
    expect(status()).toContain(fill(W.play.status.shrinks, { percent: "5.9", height: "12.7" }));
    for (let i = 0; i < 9; i += 1) press(W.play.ten);
    await waitFor(() => expect(status()).toContain(W.play.status.smooth));
    press(W.play.grade);
    expect(status()).toContain(fill(W.play.status.fresh_slow, { height: "2.2", limit: "0.89" }));
  });

  it("lets a heavier blade go faster, and says when the blade takes off at once", async () => {
    renderWithProviders(<WashboardPage />);
    await scene();
    setSlider(W.play.mass, "1000");
    await waitFor(() => expect(status()).toContain(fill(W.play.status.fresh_slow, { height: "2.3", limit: "1.39" })));
    press(W.play.above);
    expect(sliderText(W.play.speed)).toMatch(/^1\.88/);
    setSlider(W.play.mass, "100");
    setSlider(W.play.speed, "2");
    await waitFor(() => expect(status()).toContain(W.play.status.leaves_first));
  });

  it("sets up the light blade and the growth by the paper's formula", async () => {
    renderWithProviders(<WashboardPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(W.play.mass)).toMatch(/^150\b/));
    expect(status()).toContain(fill(W.play.status.fresh_fast, { height: "2.3", limit: "0.68" }));
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(W.play.speed)).toMatch(/^1\.1/));
    expect(screen.getByText("21 cm")).toBeInTheDocument();
  });

  it("drives by itself for a reader who did not ask for calm, until it is paused", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ ...calm(query), matches: false }));
    renderWithProviders(<WashboardPage />);
    await scene();
    await waitFor(() => expect(status().join()).toContain("9.4 %"), { timeout: 60_000 });
    press("Pause");
    expect(screen.getByRole("button", { name: "Run" })).toBeInTheDocument();
    const held = (await scene()).textContent;
    await act(() => new Promise((done) => setTimeout(done, 800)));
    expect((await scene()).textContent).toBe(held);
  }, 180_000);

  it("previews ripples already risen, no controls", async () => {
    renderWithProviders(<WashboardPreview paused />);
    await scene();
    expect(screen.getByText(fill(W.play.pass, { n: "18" }))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
