/**
 * Easter's page against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; a year chosen; the years in which rule and sky disagree, a week and a month, earlier and later;
 * the same moon nineteen years on; the clock started and paused; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion; the years stand still until they are started for everyone.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { EasterPage, EasterPreview } from "./easter-page";
import { dateText } from "./easter-views";

const X = E.easter;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replace(/\u00a0/g, " ");
/** The day so many days after 21 March as the page writes it, in its own tag for English. */
const on = (day: number) => dateText(2027, day, "en-GB", { day: "numeric", month: "long" });
const rule = (year: number, moon: number, easter: number) =>
  fill(P.status.rule, { year: String(year), moon: on(moon), easter: on(easter) });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const sheet = () => screen.findByRole("img", { name: fill(X.view_sheet) });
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

describe("when Easter is", () => {
  it("draws the sheet and both charts, every equation explained, and starts with 2027", async () => {
    renderWithProviders(<EasterPage />);
    await sheet();
    expect(screen.getByRole("img", { name: X.view_cycle })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_often })).toBeInTheDocument();
    // Two in the model, two in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toHaveTextContent(rule(2027, 1, 7));
    expect(status()).toHaveTextContent(P.status.same);
  });

  it("says by how much and why rule and sky disagree, whichever way", async () => {
    renderWithProviders(<EasterPage />);
    await sheet();
    const cases = [
      { year: 2049, moon: 27, easter: 28, line: fill(P.status.week, { sky: on(35) }) },
      { year: 2045, moon: 12, easter: 19, line: fill(P.status.week, { sky: on(12) }) },
      { year: 2019, moon: 28, easter: 31, line: fill(P.status.month_later, { weeks: "4", sky: on(3) }) },
      { year: 2353, moon: 0, easter: 1, line: fill(P.status.month_earlier, { weeks: "5", sky: on(36) }) },
    ];
    for (const { year, moon, easter, line } of cases) {
      setSlider(P.year, year);
      expect(status()).toHaveTextContent(rule(year, moon, easter));
      expect(status()).toHaveTextContent(line);
    }
  });

  it("goes to the next year apart, and nineteen years on to the same moon", async () => {
    renderWithProviders(<EasterPage />);
    await sheet();
    press(P.again);
    expect(status()).toHaveTextContent(rule(2046, 1, 4));
    setSlider(P.year, 2027);
    press(P.apart);
    expect(status()).toHaveTextContent(rule(2038, 28, 35));
    setSlider(P.year, 2500);
    expect(screen.getByRole("button", { name: P.again })).toBeDisabled();
  });

  it("lets the years run when asked, and holds them", async () => {
    renderWithProviders(<EasterPage />);
    await sheet();
    expect(status()).not.toHaveTextContent(P.status.running);
    press("Start");
    expect(status()).toHaveTextContent(P.status.running);
    press("Pause");
    expect(status()).not.toHaveTextContent(P.status.running);
  });

  it("sets a check case up: the full moon of 1962", async () => {
    renderWithProviders(<EasterPage />);
    await sheet();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(status()).toHaveTextContent(rule(1962, 28, 32));
  });

  it("previews the sheet, no controls", async () => {
    renderWithProviders(<EasterPreview paused />);
    expect(await sheet()).toBeInTheDocument();
    expect(screen.getByText("2027")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
