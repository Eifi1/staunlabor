/**
 * The page of the growing dominoes against the defaults the real API gives (`src/test/experiments.ts`) and
 * the browser's port of the model: the drawings, every equation explained; the row standing, falling to its
 * end, and stopping at a step that is too big or after too weak a knock; a gap no stone reaches over; the check cases' "Set it up"; and
 * the preview.
 *
 * Read for a reader who asked for reduced motion; the row falls only once it is started.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DominoesPage, DominoesPreview } from "./dominoes-page";

const X = E.dominoes;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const row = () => screen.findByRole("img", { name: X.view_row });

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

describe("the small one that topples the big", () => {
  it("draws the row, the energies and the limit, every equation explained", async () => {
    renderWithProviders(<DominoesPage />);
    await row();
    expect(screen.getByRole("img", { name: X.view_energy })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_limit })).toBeInTheDocument();
    // Five in the mathematical background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(screen.getByText(X.sweet.tower)).toBeInTheDocument();
  });

  it("starts with thirteen stones standing, the last one a metre high", async () => {
    renderWithProviders(<DominoesPage />);
    const scene = await row();
    expect(status()).toContain(fill(X.play.status.stands, { n: "13" }));
    expect(scene).toHaveTextContent("1.04 m");
    expect(sliderText(X.play.factor)).toMatch(/1\.50/);
  });

  it("falls to the last stone once it is started", async () => {
    renderWithProviders(<DominoesPage />);
    await row();
    press("Start");
    await waitFor(() => expect(status()).toContain("1.04 m"), { timeout: 60_000 });
    expect(status()).toContain(fill(X.play.status.all, { n: "13", height: "1.04 m", times: "2.1 · 10¹⁰" }));
  }, 180_000);

  it("stops at the second stone when each is 1.8 times the last", async () => {
    renderWithProviders(<DominoesPage />);
    await row();
    press(fill(X.play.step, { times: "1.8" }));
    expect(sliderText(X.play.factor)).toMatch(/1\.80/);
    press("Start");
    await waitFor(() => expect(status()).toContain(fill(X.play.status.stops, { n: "2", limit: "1.67" })), {
      timeout: 60_000,
    });
  }, 180_000);

  it("blames the nudge, not the factor, when a running row would carry it", async () => {
    renderWithProviders(<DominoesPage />);
    await row();
    setSlider(X.play.gap, "20");
    setSlider(X.play.factor, "1.2");
    press("Start");
    await waitFor(() => expect(status()).toContain(fill(X.play.status.feeble, { n: "2", limit: "1.43" })), {
      timeout: 60_000,
    });
  }, 180_000);

  it("stands the stones up again when a slider is moved, and hits nothing over too wide a gap", async () => {
    renderWithProviders(<DominoesPage />);
    await row();
    setSlider(X.play.gap, "70");
    setSlider(X.play.stones, "8");
    expect(status()).toContain(fill(X.play.status.stands, { n: "8" }));
    expect(screen.getByText(X.play.no_hit)).toBeInTheDocument();
    expect(screen.getByText(X.play.no_speed)).toBeInTheDocument();
  });

  it("sets up the row of equal stones", async () => {
    renderWithProviders(<DominoesPage />);
    await row();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(X.play.factor)).toMatch(/1\.00/));
    expect(status()).toContain(fill(X.play.status.stands, { n: "25" }));
  });

  it("previews the row, no controls", async () => {
    renderWithProviders(<DominoesPreview paused />);
    expect(await row()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
