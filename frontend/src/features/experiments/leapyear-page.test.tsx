/**
 * The leap year's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; Christmas in summer without leap days, back in winter once a rule is chosen; the
 * ten days of 1582; a rule of one's own and its bounds; the clock started and paused; a check case's "Set it
 * up"; the preview.
 *
 * Read for a reader who asked for reduced motion, so the years stand still until they are started.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LeapyearPage, LeapyearPreview } from "./leapyear-page";

const X = E.leapyear;
const P = X.play;
/** A status line up to its date, which each language's own format writes. */
const line = (text: string, values: Record<string, string>) =>
  Object.entries(values)
    .reduce((filled, [key, value]) => filled.replace(`{{${key}}}`, value), text)
    .split("{{date}}")[0];
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** The page's own line: the kit has status regions of its own. */
const status = () => screen.getAllByRole("status").find((element) => element.matches("p.text-primary"));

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

describe("the day that comes every four years", () => {
  it("draws the calendar and the chart, every equation explained, and starts in step with the seasons", async () => {
    renderWithProviders(<LeapyearPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(status()).toHaveTextContent(line(P.status.start, { year: "2000" }));
  });

  it("has Christmas in summer after 383 years without leap days, and in winter with every rule", async () => {
    renderWithProviders(<LeapyearPage />);
    await scene();
    setSlider(P.years, "383");
    expect(status()).toHaveTextContent(line(P.status.later, { year: "2383", days: "92.8" }));
    expect(status()).toHaveTextContent(P.christmas.summer);
    for (const rule of [P.rules.julian, P.rules.gregorian, P.rules.own]) {
      pick(rule);
      expect(status()).toHaveTextContent(P.christmas.winter);
    }
    pick(P.rules.gregorian);
    expect(status()).toHaveTextContent(line(P.status.kept, { year: "2383" }));
  });

  it("comes to the ten days of 1582 from the year of Nicaea", async () => {
    renderWithProviders(<LeapyearPage />);
    await scene();
    press(P.reform);
    expect(status()).toHaveTextContent(line(P.status.earlier, { year: "1582", days: "9.6" }));
    expect(screen.getByRole("radio", { name: P.rules.julian })).toBeChecked();
  });

  it("takes a rule of one's own, never with more leap days than years", async () => {
    renderWithProviders(<LeapyearPage />);
    await scene();
    expect(screen.queryByRole("slider", { name: P.cycle })).not.toBeInTheDocument();
    pick(P.rules.own);
    setSlider(P.years, "4000");
    expect(status()).toHaveTextContent(line(P.status.kept, { year: "6000" }));
    setSlider(P.cycle, "4");
    expect(sliderText(P.leap)).toMatch(/^4/);
    setSlider(P.leap, "1");
    expect(status()).toHaveTextContent(line(P.status.earlier, { year: "6000", days: "31.2" }));
  });

  it("lets the years run when asked, and holds them", async () => {
    renderWithProviders(<LeapyearPage />);
    await scene();
    press("Start");
    expect(status()).toHaveTextContent(P.status.running);
    press("Pause");
    expect(status()).not.toHaveTextContent(P.status.running);
    setSlider(P.years, "100");
    expect(status()).toHaveTextContent(line(P.status.later, { year: "2100", days: "24.2" }));
  });

  it("sets a check case up: the reform", async () => {
    renderWithProviders(<LeapyearPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(status()).toHaveTextContent(line(P.status.earlier, { year: "1582", days: "9.6" }));
  });

  it("previews a calendar without leap days, no controls", async () => {
    renderWithProviders(<LeapyearPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText("2340")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
