/**
 * The page of Voyager's generators against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the two
 * drawings, every equation explained, the launch; November 2026; thermocouples that do not age; a larger panel; five years at a time
 * for a reader who asked for reduced motion, and back to the launch; the last year; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom Run adds five years at once, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { formatNumber } from "@/shared/lib/format";
import { NuclearbatteryPage, NuclearbatteryPreview } from "./nuclearbattery-page";
import { areaText, powerText } from "./nuclearbattery-views";
import { figures, type Setup } from "./simulate/nuclearbattery";

const X = E.nuclearbattery;
const START: Setup = { years: 0, couples: "ageing", panel_m2: 50 };
const plain = (text: string) => text.replaceAll("\u00a0", " ");
/** The page's line for a setting, from the port and the catalogue. */
const line = (change: Partial<Setup>) => {
  const setup = { ...START, ...change };
  const f = figures(setup);
  const values: Record<string, string> = {
    years: formatNumber(setup.years, 1, "en"),
    distance: formatNumber(f.distance_au, 1, "en"),
    generator: powerText(f.electric_w, "en"),
    panel: powerText(f.panel_w, "en"),
    needed: areaText(f.needed_m2, "en"),
  };
  return plain(
    Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), X.play.status),
  );
};
/** The page's own line among the status regions: the kit's tiles have some, too. */
const says = (change: Partial<Setup>) =>
  waitFor(() => expect(screen.getAllByRole("status").map((el) => plain(el.textContent ?? ""))).toContain(line(change)));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const drawing = () => screen.findByRole("img", { name: X.view_probe });
const lit = (lamps: string) => screen.getByTestId(lamps).querySelectorAll('[data-lit="yes"]').length;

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

describe("nearly fifty years of power without the Sun", () => {
  it("starts at the launch, where the panel is far ahead, every equation explained", async () => {
    renderWithProviders(<NuclearbatteryPage />);
    await drawing();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Three in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says({});
    expect(lit("generator-lamps")).toBe(47);
    expect(lit("panel-lamps")).toBe(50);
    // The panel's 13 kW are far above the chart.
    expect(screen.queryByTestId("panel-dot")).not.toBeInTheDocument();
  });

  it("has 215 W left in November 2026, the panel less than one", async () => {
    renderWithProviders(<NuclearbatteryPage />);
    await drawing();
    press(X.play.late);
    await says({ years: 49.2 });
    expect(line({ years: 49.2 })).toContain("215 W");
    expect(line({ years: 49.2 })).toContain("0.44 W");
    expect(lit("generator-lamps")).toBe(22);
    expect(lit("panel-lamps")).toBe(1);
    expect(screen.getByTestId("panel-dot")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: X.play.late })).toBeDisabled();
  });

  it("would have 319 W with thermocouples that do not age", async () => {
    renderWithProviders(<NuclearbatteryPage />);
    await drawing();
    press(X.play.late);
    act(() => fireEvent.click(screen.getByRole("radio", { name: X.play.fresh })));
    await says({ years: 49.2, couples: "fresh" });
    expect(line({ years: 49.2, couples: "fresh" })).toContain("319 W");
  });

  it("gives four times as much from a panel four times as large", async () => {
    renderWithProviders(<NuclearbatteryPage />);
    await drawing();
    setSlider(X.play.panel, 200);
    await says({ panel_m2: 200 });
    expect(figures({ ...START, panel_m2: 200 }).panel_w).toBeCloseTo(4 * figures(START).panel_w, 6);
  });

  it("goes five years at a time for a reader without motion, back to the launch, and on from the end", async () => {
    renderWithProviders(<NuclearbatteryPage />);
    await drawing();
    press(PLAY.start);
    await says({ years: 5 });
    press(PLAY.restart);
    await says({});
    setSlider(X.play.years, 60);
    await says({ years: 60 });
    press(PLAY.start);
    await says({ years: 5 });
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<NuclearbatteryPage />);
    await drawing();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    // Six cases, the gram's without a setting.
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await says({ years: 23, couples: "fresh" });
    act(() => fireEvent.click(buttons[1]));
    await says({ years: 30.3 });
  });

  it("previews the way out, no controls", async () => {
    renderWithProviders(<NuclearbatteryPreview paused />);
    expect(await drawing()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
