/**
 * The page of the egg that grows in water against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the glass, the course and the trick drawn,
 * every equation explained; water, salt water and sugar tell the egg, the red blood cell
 * and the leaf cell where they end; the leaf hangs once its cells stop pushing; the check
 * cases' "Set it up"; the preview.
 *
 * The twelve seconds of a run are not waited for: a case sets the glass to its moment.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { OsmosisPage, OsmosisPreview } from "./osmosis-page";

const O = E.osmosis;
const S = O.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() => expect(screen.getByText(fill(line, values))).toBeInTheDocument());
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: O.view_scene });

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

describe("the egg that grows in water", () => {
  it("draws the glass, the course and the trick, every equation explained", async () => {
    renderWithProviders(<OsmosisPage />);
    await scene();
    expect(screen.getByRole("img", { name: O.view_course })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: O.view_trick })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.endless, { now: "100" });
    expect(screen.getByText(O.sweet.salad)).toBeInTheDocument();
  });

  it("shrinks the egg in sea water and swells it in thin sugar water", async () => {
    renderWithProviders(<OsmosisPage />);
    await scene();
    press(O.play.sea);
    await says(S.shrinks, { now: "100", end: "40" });
    pick(O.play.solutes.sugar);
    setSlider(O.play.grams, "50");
    await says(S.swells, { now: "100", end: "149" });
    press(O.play.water);
    await says(S.endless, { now: "100" });
  });

  it("keeps the red blood cell in saline and bursts it in water", async () => {
    renderWithProviders(<OsmosisPage />);
    await scene();
    pick(O.play.cells.red);
    await says(S.bursts, { now: "100" });
    setSlider(O.play.grams, "9");
    await says(S.keeps, { now: "100", end: "97" });
    expect(screen.getByText(O.play.burst_tile)).toBeInTheDocument();
  });

  it("keeps the leaf up in water, hardly in a little salt, and lets it hang in more", async () => {
    renderWithProviders(<OsmosisPage />);
    await scene();
    pick(O.play.cells.leaf);
    await says(S.crisp, { now: "4.3", end: "4.3" });
    expect(Number(screen.getByTestId("sprig").dataset.bend)).toBeCloseTo(0, 5);
    setSlider(O.play.grams, "5.2");
    await waitFor(() => expect(screen.getByText(/almost limp/)).toBeInTheDocument());
    setSlider(O.play.grams, "9");
    await says(S.limp, { now: "4.3", same: "5.8" });
  });

  it("sets up the burst's, the sea's and the egg's half day", async () => {
    renderWithProviders(<OsmosisPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await says(S.bursts, { now: "100" });
    act(() => fireEvent.click(buttons[4]));
    await says(S.limp, { now: "4.3", same: "5.8" });
    act(() => fireEvent.click(buttons[5]));
    // 94.7 g of 75.5: a quarter more.
    await says(S.endless, { now: "125" });
    expect(screen.getByText(fill(O.scene.after_h, { t: "12" }))).toBeInTheDocument();
  });

  it("previews the egg in water, no controls", async () => {
    renderWithProviders(<OsmosisPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByTestId("cell")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
