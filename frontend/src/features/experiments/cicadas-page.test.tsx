/**
 * The cicadas' page against a mocked engine whose defaults are the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the status line for each way two cycles can meet; the buttons; the years started and
 * paused; a check case's "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion; the sheet stands full until the years are started, for everyone.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CicadasPage, CicadasPreview } from "./cicadas-page";

const X = E.cicadas;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const fill = (line: string, values: Record<string, string> = {}) =>
  Object.entries(values)
    .reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line)
    .replace(/\u00a0/g, " ");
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

describe("why some cicadas come every 17 years", () => {
  it("draws the sheet and the chart, every equation explained, and starts with 17 against 4", async () => {
    renderWithProviders(<CicadasPage />);
    await sheet();
    expect(screen.getByRole("img", { name: fill(X.view_luck) })).toBeInTheDocument();
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toHaveTextContent(fill(P.status.pair, { cycle: "17", rival: "4" }));
    expect(status()).toHaveTextContent(fill(P.status.any_start, { every: "4", gap: "68" }));
  });

  it("says how the two meet, whichever way it is", async () => {
    renderWithProviders(<CicadasPage />);
    await sheet();
    const cases = [
      { cycle: 16, rival: 4, start: 0, line: fill(P.status.always) },
      { cycle: 16, rival: 4, start: 1, line: fill(P.status.never_all) },
      { cycle: 15, rival: 6, start: 3, line: fill(P.status.this_start, { every: "2", gap: "30" }) },
      { cycle: 15, rival: 6, start: 1, line: fill(P.status.never_some, { every: "2" }) },
      { cycle: 13, rival: 6, start: 5, line: fill(P.status.any_start, { every: "6", gap: "78" }) },
    ];
    for (const { cycle, rival, start, line } of cases) {
      setSlider(P.cycle, cycle);
      setSlider(P.rival, rival);
      setSlider(P.start, start);
      expect(status()).toHaveTextContent(fill(P.status.pair, { cycle: String(cycle), rival: String(rival) }));
      expect(status()).toHaveTextContent(line);
    }
  });

  it("keeps the rival's first year within its cycle when that gets shorter", async () => {
    renderWithProviders(<CicadasPage />);
    await sheet();
    setSlider(P.start, 3);
    setSlider(P.rival, 2);
    expect(screen.getByRole("slider", { name: P.start })).toHaveValue("1");
  });

  it("takes a year off the cycle, and sets up the two broods of 2024", async () => {
    renderWithProviders(<CicadasPage />);
    await sheet();
    press(P.shorter);
    expect(status()).toHaveTextContent(fill(P.status.always));
    press(P.broods);
    expect(status()).toHaveTextContent(fill(P.status.any_start, { every: "13", gap: "221" }));
    setSlider(P.cycle, 10);
    expect(screen.getByRole("button", { name: P.shorter })).toBeDisabled();
  });

  it("lets the years run when asked, and holds them", async () => {
    renderWithProviders(<CicadasPage />);
    await sheet();
    const running = fill(P.status.running);
    expect(status()).not.toHaveTextContent(running);
    press("Start");
    expect(status()).toHaveTextContent(running);
    press("Pause");
    expect(status()).not.toHaveTextContent(running);
  });

  it("sets a check case up: even and odd years", async () => {
    renderWithProviders(<CicadasPage />);
    await sheet();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(status()).toHaveTextContent(fill(P.status.pair, { cycle: "14", rival: "4" }));
    expect(status()).toHaveTextContent(fill(P.status.never_some, { every: "2" }));
  });

  it("previews the sheet, no controls", async () => {
    renderWithProviders(<CicadasPreview paused />);
    expect(await sheet()).toBeInTheDocument();
    expect(screen.getByText(fill(X.drawing.pair, { cycle: "17", rival: "4" }))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
