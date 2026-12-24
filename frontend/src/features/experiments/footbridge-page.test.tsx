/**
 * The swaying footbridge's page with the engine's defaults (`src/test/experiments.ts`): the three views,
 * every equation explained; what the reader is told on either side of the critical number; a minute run
 * ahead; the crowd test; other people; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FootbridgePage, FootbridgePreview } from "./footbridge-page";
import { useTried } from "./tried";

const F = E.footbridge;
const S = F.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(status()).toContain(text));
const bridge = () => screen.findByRole("img", { name: F.view_bridge });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** The line in the drawing: how many people, and how far the bridge sways. */
const now = () => {
  const [before, between, after] = F.scene.now.split(/\{\{n\}\}|\{\{mm\}\}/);
  const line = screen.getByText((text) => text.startsWith(before) && text.includes(between) && text.endsWith(after));
  const [people, mm] = (line.textContent ?? "").match(/\d+/g) ?? [];
  return { people: Number(people), mm: Number(mm) };
};

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  // Nothing moves by itself, and time run ahead has passed at once: what is read here waits for no frame.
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

describe("a bridge that begins to sway above a number of people", () => {
  it("draws the bridge, its course and the sway that remains, every equation explained, a hundred at rest", async () => {
    renderWithProviders(<FootbridgePage />);
    expect(await bridge()).toBeInTheDocument();
    for (const name of [F.view_chart, F.view_steady]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(S.quiet, { n: "100", least: "149" }));
    expect(now()).toEqual({ people: 100, mm: 0 });
  });

  it("says that the sway grows from 149 people on, and not with twice the damping", async () => {
    renderWithProviders(<FootbridgePage />);
    await bridge();
    setSlider(F.play.people, "200");
    await says(fill(S.growing, { n: "200", least: "149", min: "1.1", mm: "66" }));
    expect(now().people).toBe(200);
    setSlider(F.play.people, "148");
    await says(fill(S.quiet, { n: "148", least: "149" }));
  });

  it("lets ten more on every minute up to 200, sways by 5 cm, and calms down with fewer", async () => {
    renderWithProviders(<FootbridgePage />);
    await bridge();
    press(F.play.test);
    await waitFor(() => expect(now().people).toBe(200), { timeout: 60_000 });
    expect(now().mm).toBeGreaterThanOrEqual(45);
    expect(now().mm).toBeLessThan(55);
    const swayed = now().mm;
    setSlider(F.play.people, "50");
    await says(fill(S.calming, { n: "50", least: "149" }));
    press(F.play.minute);
    await waitFor(() => expect(now().mm).toBeLessThan(swayed / 2), { timeout: 60_000 });
  }, 180_000);

  it("begins again at rest with other people", async () => {
    renderWithProviders(<FootbridgePage />);
    await bridge();
    setSlider(F.play.people, "300");
    press(F.play.minute);
    await waitFor(() => expect(now().mm).toBeGreaterThan(0), { timeout: 60_000 });
    press(F.play.others);
    await waitFor(() => expect(now()).toEqual({ people: 300, mm: 0 }));
  }, 180_000);

  it("sets up every check case", async () => {
    renderWithProviders(<FootbridgePage />);
    await bridge();
    const buttons = screen.getAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    for (const [i, people] of [100, 149, 164, 200, 100, 160].entries()) {
      act(() => void fireEvent.click(buttons[i]));
      await waitFor(() => expect(now().people).toBe(people));
    }
  });

  it("shows 250 people on a swaying bridge on the overview", async () => {
    renderWithProviders(<FootbridgePreview paused />);
    expect(await bridge()).toBeInTheDocument();
    expect(now().people).toBe(250);
    expect(now().mm).toBeGreaterThan(66);
  });
});
