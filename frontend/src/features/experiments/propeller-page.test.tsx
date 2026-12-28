/**
 * The propeller's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawing and the trick's
 * chart, every equation explained; four times the disc for half the power; under way, where the gain runs out, and a jet too fast for the
 * model; water; a check's "Set it up"; the restart; the preview.
 *
 * Read for a reader who asked for reduced motion: the dots stand, every number is there at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PropellerPage, PropellerPreview } from "./propeller-page";

const X = E.propeller;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number, whose name carries its unit. */
const typeIn = (label: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${label} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (...lines: [string, Record<string, string>?][]) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(
    plain(lines.map(([line, values]) => fill(line, values ?? {})).join(" ")),
  );

beforeEach(() => {
  mockExperiments();
  // jsdom has no matchMedia; here it answers as the browser of a reader who asked for reduced motion.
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

describe("the propeller", () => {
  it("draws the stream and the chart, every equation explained, and needs 11.4 kW at the start", async () => {
    renderWithProviders(<PropellerPage />);
    expect(plain((await scene()).textContent)).toContain("22.8 m/s");
    expect(screen.getByRole("img", { name: X.view_chart })).toHaveTextContent(X.chart.cruise.replace(/\u00a0/g, " "));
    // Two in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(10);
    says([P.status.rest, { power: "11.4 kW", four: "5.7 kW" }]);
  });

  it("needs half the power with four times the disc, until the disc is as large as it gets", async () => {
    renderWithProviders(<PropellerPage />);
    await scene();
    press(P.enlarge);
    expect(sliderText(P.diameter_m)).toMatch(/^4\.0\b/);
    says([P.status.rest, { power: "5.7 kW", four: "2.8 kW" }]);
    press(P.enlarge);
    expect(screen.getByRole("button", { name: P.enlarge })).toBeDisabled();
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    says([P.status.rest, { power: "11.4 kW", four: "5.7 kW" }]);
  });

  it("gains less under way, and with a large disc next to nothing", async () => {
    renderWithProviders(<PropellerPage />);
    await scene();
    typeIn(P.speed_m_s, "m/s", "20");
    says(
      [P.status.moving, { speed: "20.0", power: "25.2 kW", useful: "79" }],
      [P.status.fourfold, { four: "21.5 kW" }],
    );
    typeIn(P.diameter_m, "m", "12");
    says([P.status.moving, { speed: "20.0", power: "20.2 kW", useful: "99" }], [P.status.spent]);
    typeIn(P.speed_m_s, "m/s", "60");
    says([P.status.nearly_all, { speed: "60.0", power: "60.1 kW" }], [P.status.spent]);
  });

  it("says where the jet is too fast for the model", async () => {
    renderWithProviders(<PropellerPage />);
    await scene();
    typeIn(P.diameter_m, "m", "0.3");
    says([P.status.rest, { power: "76.0 kW", four: "38.0 kW" }], [P.status.rough]);
  });

  it("needs far less in water, where nothing travels faster than 15 m/s", async () => {
    renderWithProviders(<PropellerPage />);
    await scene();
    pick(P.media.water);
    says([P.status.rest, { power: "394 W", four: "197 W" }]);
    pick(P.media.air);
    typeIn(P.speed_m_s, "m/s", "40");
    pick(P.media.water);
    expect(sliderText(P.speed_m_s)).toMatch(/^15\.0\b/);
  });

  it("sets up the textbook's propeller at rest and the boat's in water", async () => {
    renderWithProviders(<PropellerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    says([P.status.rest, { power: "860 W", four: "430 W" }]);
    act(() => fireEvent.click(buttons[4]));
    says([P.status.moving, { speed: "4.0", power: "5.3 kW", useful: "75" }], [P.status.fourfold, { four: "4.4 kW" }]);
    expect(screen.getByRole("radio", { name: P.media.water })).toBeChecked();
  });

  it("previews the stream, no controls", async () => {
    renderWithProviders(<PropellerPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
