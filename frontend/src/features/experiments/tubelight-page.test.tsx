/**
 * The page of the tube that shines unseen against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the status as the coat gets thin, bare and thick; a single
 * powder; the check cases' "Set it up"; the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the drawing stands until Run, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { formatNumber } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TubelightPage, TubelightPreview } from "./tubelight-page";

const X = E.tubelight;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const scene = () => screen.findByRole("img", { name: X.view_tube });
const lumens = (value: number) => `${formatNumber(value, 0, "en")} lm`;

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

describe("the tube that shines unseen", () => {
  it("draws tube, bars, curve and quanta, every equation explained, and says how many quanta get out", async () => {
    renderWithProviders(<TubelightPage />);
    expect(within(await scene()).getByText(lumens(3941))).toBeInTheDocument();
    for (const name of [X.view_bars, X.view_chart, X.view_quantum]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Three in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByText(fill(P.status.good, { out: "79" }))).toBeInTheDocument();
  });

  it("goes nearly dark without the powder, has gaps when thin and holds light back when thick", async () => {
    renderWithProviders(<TubelightPage />);
    await scene();
    setSlider(P.layers, "0");
    expect(await screen.findByText(fill(P.status.bare, { lumens: "137" }))).toBeInTheDocument();
    setSlider(P.layers, "1");
    expect(await screen.findByText(fill(P.status.thin, { missed: "37", out: "54" }))).toBeInTheDocument();
    setSlider(P.layers, "12");
    expect(await screen.findByText(fill(P.status.thick, { out: "70" }))).toBeInTheDocument();
  });

  it("shines with one powder alone, as many quanta and other lumens", async () => {
    renderWithProviders(<TubelightPage />);
    const view = within(await scene());
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.coats.green })));
    expect(await view.findByText(lumens(7738))).toBeInTheDocument();
    expect(screen.getByText(fill(P.status.good, { out: "79" }))).toBeInTheDocument();
  });

  it("sets up the red powder of the last example", async () => {
    renderWithProviders(<TubelightPage />);
    const view = within(await scene());
    setSlider(P.layers, "1");
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(await view.findByText(lumens(3549))).toBeInTheDocument();
    await waitFor(() => expect(sliderText(P.layers)).toMatch(/^4\.0\b/));
    expect(screen.getByRole("radio", { name: P.coats.red })).toBeChecked();
  });

  it("previews the bare tube before it gets its coat, no controls", async () => {
    renderWithProviders(<TubelightPreview paused />);
    expect(within(await scene()).getByText(lumens(137))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
