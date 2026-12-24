/**
 * The antibodies' page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; cells tested one by one and by the hundred thousand until one fits; its clone, day
 * by day to a million; another germ; other keys, which begin anew; the check cases' "Set it up"; the search that runs by
 * itself; and the preview. The visitor asks for reduced motion, so nothing runs until a button starts it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AntibodyPage, AntibodyPreview } from "./antibody-page";

const M = E.antibody;
const P = M.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the page's first status; the check cases announce what they set up in one of their own. */
const status = () => screen.getAllByRole("status")[0].textContent ?? "";
const says = (line: string, values: Record<string, string>) => waitFor(() => expect(status()).toBe(fill(line, values)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: M.view_scene });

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

describe("billions of keys in the blood", () => {
  it("draws the germ, the clone's growth and the chance, every equation explained", async () => {
    renderWithProviders(<AntibodyPage />);
    await scene();
    for (const view of [M.view_growth, M.view_chance]) {
      expect(screen.getByRole("img", { name: view })).toBeInTheDocument();
    }
    // Five in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(P.status.none, { keys: "100,000" });
    expect(screen.getByText(M.model.none_numbers)).toBeInTheDocument();
    expect(screen.getByText(M.sweet.trick)).toBeInTheDocument();
  });

  it("tests one cell, then a hundred thousand, among which cell 70,914 fits", async () => {
    renderWithProviders(<AntibodyPage />);
    await scene();
    press(P.one);
    await says(P.status.search, { cells: "1", share: "0.0" });
    expect(screen.getByText(fill(M.scene.cell, { number: "1" }))).toBeInTheDocument();
    press(P.many);
    await says(P.status.growing, { first: "70,914", days: "0.0", copies: "1" });
    expect(screen.getByText(fill(M.scene.cell, { number: "70,914" }))).toBeInTheDocument();
  });

  it("grows the clone to a million in 6.6 days, and in 4.4 the second time", async () => {
    renderWithProviders(<AntibodyPage />);
    await scene();
    press(P.many);
    setSlider(P.days, "2");
    await says(P.status.growing, { first: "70,914", days: "2.0", copies: "64" });
    setSlider(P.days, "6.6");
    await says(P.status.enough, { first: "70,914", days: "6.6", needed: "1,000,000", second: "4.4" });
    expect(screen.getByText(fill(M.scene.copies, { copies: "1,000,000" }))).toBeInTheDocument();
  });

  it("takes another germ, and begins anew with other keys", async () => {
    renderWithProviders(<AntibodyPage />);
    await scene();
    press(P.many);
    press(P.another);
    await says(P.status.none, { keys: "100,000" });
    press(P.many);
    await says(P.status.growing, { first: "15,065", days: "0.0", copies: "1" });
    setSlider(P.cuts, "4");
    await says(P.status.none, { keys: "10,000" });
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<AntibodyPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    // Enough keys for ten spots.
    act(() => fireEvent.click(buttons[2]));
    await says(P.status.search, { cells: "46,052", share: "36.9" });
    // Two days, six divisions.
    act(() => fireEvent.click(buttons[4]));
    await says(P.status.growing, { first: "70,914", days: "2.0", copies: "64" });
    // A million cells with keys of four cuts.
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(P.cuts)).toMatch(/^4\b/));
  });

  it("searches by itself once asked", async () => {
    renderWithProviders(<AntibodyPage />);
    await scene();
    press("Start");
    await waitFor(() => expect(status()).toContain(P.status.search.split("{{cells}}")[0]), { timeout: 60_000 });
  }, 180_000);

  it("previews the scene alone, no controls", async () => {
    renderWithProviders(<AntibodyPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
