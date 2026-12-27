/**
 * The page of the ground that never thaws against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation
 * explained; the thaw of a September day over ground that stays frozen; deep snow, under which it all thaws; bare ground; the soils;
 * the ends at which nothing ever thaws or freezes; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the year stands still until he starts it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PermafrostPage, PermafrostPreview } from "./permafrost-page";
import { useTried } from "./tried";

const S = E.permafrost;
const T = S.play.status;
const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replace(`{{${key}}}`, value), text);
/** What stands in the page's own status line; the kit's tiles have empty ones of their own. */
const texts = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (text: string) => waitFor(() => expect(texts()).toContain(plain(text)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const ground = () => screen.findByRole("img", { name: S.view_ground });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});
afterEach(() => vi.unstubAllGlobals());

describe("the ground that never thaws", () => {
  it("opens in September, the meadow thawed and frozen beneath, every equation explained", async () => {
    renderWithProviders(<PermafrostPage />);
    const view = await ground();
    for (const name of [S.view_year, S.view_snow]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(T.for_good, { layer: "1.26", base: "135" }));
    expect(view.textContent).toMatch(/September/);
    expect(screen.getByTestId("grass")).toBeInTheDocument();
    expect(screen.getByTestId("deep")).toBeInTheDocument();
  });

  it("loses the permafrost under deep snow, and has the most of it without any", async () => {
    renderWithProviders(<PermafrostPage />);
    await ground();
    press(S.play.deep_snow);
    await says(fill(T.winter, { layer: "0.99" }));
    expect(screen.queryByTestId("deep")).not.toBeInTheDocument();
    press(S.play.bare);
    await says(fill(T.for_good, { layer: "1.26", base: "393" }));
    setSlider(S.play.snow, "24");
    await says(fill(T.edge, { layer: "1.25" }));
  });

  it("thaws less deep in peat than in gravel", async () => {
    renderWithProviders(<PermafrostPage />);
    await ground();
    pick(S.play.soils.peat);
    await says(fill(T.for_good, { layer: "0.76", base: "173" }));
    pick(S.play.soils.gravel);
    await says(fill(T.for_good, { layer: "1.96", base: "118" }));
  });

  it("shows snow in winter, grass in summer", async () => {
    renderWithProviders(<PermafrostPage />);
    await ground();
    setSlider(S.play.day, "15");
    await waitFor(() => expect(screen.getByTestId("snow")).toBeInTheDocument());
    expect(screen.queryByTestId("grass")).not.toBeInTheDocument();
    setSlider(S.play.day, "195");
    await waitFor(() => expect(screen.getByTestId("grass")).toBeInTheDocument());
  });

  it("says so where the ground never thaws, and where it never freezes", async () => {
    renderWithProviders(<PermafrostPage />);
    await ground();
    setSlider(S.play.swing, "5");
    await says(fill(T.always, { base: "183" }));
    setSlider(S.play.mean, "5");
    await says(T.never);
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<PermafrostPage />);
    await ground();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await says(fill(T.always, { base: "666" }));
    act(() => fireEvent.click(buttons[5]));
    expect(screen.getByRole("radio", { name: S.play.soils.peat })).toBeChecked();
    await says(fill(T.for_good, { layer: "1.09", base: "102" }));
  });

  it("previews the meadow, no controls", async () => {
    renderWithProviders(<PermafrostPreview paused />);
    expect(await ground()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
