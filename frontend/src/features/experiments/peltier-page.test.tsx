/**
 * The page of the Peltier module against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`):
 * the views, every equation explained; the plate that gets colder with the current and then warmer again; the sink that is
 * too small; the bars that always balance; the check cases' "Set it up"; and the preview.
 *
 * The page is read for a reader who asked for reduced motion: the carriers stand still, and nothing else moves by itself.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PeltierPage, PeltierPreview } from "./peltier-page";
import { figures } from "./simulate/peltier";
import { useTried } from "./tried";

const G = E.peltier;
const STATUS = G.play.status;
/** A status line with its figures, as the page writes them. */
const fill = (line: string, values: { cold?: number; hot?: number; amps?: string }) =>
  line
    .replace("{{cold}}", formatNumber(values.cold ?? 0, 0, "en"))
    .replace("{{hot}}", formatNumber(values.hot ?? 0, 0, "en"))
    .replace("{{amps}}", values.amps ?? "");
const scene = () => screen.findByRole("img", { name: G.view_scene });
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));
const watts = (part: string) => Number(screen.getByTestId(`heat-${part}`).getAttribute("data-watts"));

beforeEach(() => {
  useTried.getState().forget();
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

describe("cold from nothing but a current", () => {
  it("draws the module, the two temperatures, the heat and the prices, every equation explained", async () => {
    renderWithProviders(<PeltierPage />);
    await scene();
    for (const name of [G.view_chart, G.view_heat, G.view_prices]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(fill(STATUS.helps, { cold: 6 }));
  });

  it("gets colder with the current, to a point, and then warmer again", async () => {
    renderWithProviders(<PeltierPage />);
    await scene();
    setSlider(G.play.current, "5.1");
    await says(fill(STATUS.best, { cold: -12 }));
    setSlider(G.play.current, "10");
    await says(fill(STATUS.over, { cold: 15, amps: "5.1" }));
    setSlider(G.play.current, "0");
    await says(fill(STATUS.off, { cold: 46 }));
    expect(screen.getByText(G.play.cop_none)).toBeInTheDocument();
  });

  it("warms the plate beyond the room behind a poor heat sink, and says when the solder would melt", async () => {
    renderWithProviders(<PeltierPage />);
    await scene();
    setSlider(G.play.sink, "0.5");
    setSlider(G.play.current, "9");
    await says(fill(STATUS.warm, { cold: 29 }));
    setSlider(G.play.current, "10");
    await says(fill(STATUS.solder, { hot: 142 }));
  });

  it("says when a plate is still warmer than the room, when it never gets below it, and when the module generates", async () => {
    renderWithProviders(<PeltierPage />);
    await scene();
    setSlider(G.play.current, "0.6");
    await says(fill(STATUS.helps_warm, { cold: 31 }));
    setSlider(G.play.current, "0.1");
    await says(fill(STATUS.generates, { cold: 44 }));
    expect(screen.getByText(G.play.cop_generates)).toBeInTheDocument();
    expect(screen.getByText(G.play.drawn_generates)).toBeInTheDocument();
    expect(screen.queryByText(G.play.cop_none)).not.toBeInTheDocument();
    setSlider(G.play.load, "40");
    const best = figures({ current_a: 2, load_w: 40, sink_k_w: 0.3 }).best_a;
    setSlider(G.play.current, best.toFixed(1));
    await says(fill(STATUS.best_warm, { cold: 29 }));
    // Beyond it: it never was colder than the room, so it is not "no longer" so.
    setSlider(G.play.current, "8");
    await says(
      fill(STATUS.over, {
        cold: figures({ current_a: 8, load_w: 40, sink_k_w: 0.3 }).cold_c,
        amps: formatNumber(best, 1, "en"),
      }),
    );
  });

  it("keeps the plate's heat in balance, whichever way it flows through the legs", async () => {
    renderWithProviders(<PeltierPage />);
    await scene();
    expect(watts("lifted")).toBeCloseTo(watts("load") + watts("heating") + watts("back"), 0);
    setSlider(G.play.current, "0");
    await waitFor(() => expect(screen.queryByTestId("heat-back")).not.toBeInTheDocument());
    expect(watts("away")).toBe(watts("load"));
  });

  it("sets up a check case: the data sheet's largest difference", async () => {
    renderWithProviders(<PeltierPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(fill(STATUS.best, { cold: -41 }));
  });

  it("previews the module, no controls", async () => {
    renderWithProviders(<PeltierPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
