/**
 * The page of the one that is left against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the tray, the growth, the counts and
 * the trick's trees, every equation explained; the drug given and the survivors
 * counted; the other story from the same dice; other dice and "As in 1943"; the
 * check cases' "Set it up"; and the preview.
 *
 * It is read for a reader who asked for reduced motion, for whom the dishes wait
 * for the Start button, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ResistancePage, ResistancePreview } from "./resistance-page";
import { grow, survivors, tally } from "./simulate/resistance";

const P = E.resistance;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: the dishes growing, or counted. */
const status = () =>
  screen.getAllByRole("status").find((element) => /dish/i.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const trays = () => screen.findByRole("img", { name: P.view_tray });
/** The page's words for a counted tray from `seed`. */
const counted = (story: "before" | "drug", seed: number, rate = 4.58e-9) => {
  const c = { rate, cells: 2.4e8 };
  const now = tally(c, survivors(c, grow(c, seed), story === "before"));
  return fill(P.play.status[story], { empty: String(now.empty), all: "87", most: now.most.toLocaleString("en") });
};

beforeEach(() => {
  mockExperiments();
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

describe("the one that is left", () => {
  it("draws the dishes, the growth, the counts and the trees and explains every equation", async () => {
    renderWithProviders(<ResistancePage />);
    await trays();
    for (const view of [P.view_growth, P.view_count, P.view_trick]) {
      expect(screen.getByRole("img", { name: view })).toBeInTheDocument();
    }
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toBe(fill(P.play.status.growing, { g: "0", cells: "140", with: "0", all: "87" }));
    expect(screen.getByText(P.model.experiment)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("gives the drug and counts, and tells the other story from the same dice", async () => {
    renderWithProviders(<ResistancePage />);
    await trays();
    press(P.play.give);
    await waitFor(() => expect(status()).toBe(counted("before", 1943)));
    expect(status()).toMatch(/27 of 87.*131/);
    expect(screen.getByRole("button", { name: P.play.give })).toBeDisabled();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.play.story_drug })));
    await waitFor(() => expect(status()).toBe(counted("drug", 1943)));
    expect(status()).toMatch(/27 of 87.*: 4\./);
  });

  it("throws other dice, takes another rate, and “As in 1943” sets the start again", async () => {
    renderWithProviders(<ResistancePage />);
    await trays();
    press(P.play.give);
    press(P.play.again);
    await waitFor(() => expect(status()).toBe(counted("before", 1944)));
    setSlider(P.play.rate, "0");
    await waitFor(() => expect(sliderText(P.play.rate)).toMatch(/^0\.10/));
    expect(status()).toMatch(/^After 0 doublings/);
    press(P.play.as_1943);
    await waitFor(() => expect(sliderText(P.play.rate)).toMatch(/^4\.58/));
    press(P.play.give);
    await waitFor(() => expect(status()).toBe(counted("before", 1943)));
  });

  it("sets up fifteen mutations a dish, counted", async () => {
    renderWithProviders(<ResistancePage />);
    await trays();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toBe(counted("before", 1943, 15 / (2.4e8 - 135))));
  });

  it("previews the dishes, no controls", async () => {
    renderWithProviders(<ResistancePreview paused />);
    expect(await trays()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
