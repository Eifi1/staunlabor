/**
 * The page of the ruler on the table's edge against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; the short ruler four times as fast, less with the finger
 * behind the edge; the long rulers too slow for a tone; the check cases' "Set it up"; the run; the sound greyed out where
 * there is none; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RulerbuzzPage, RulerbuzzPreview } from "./rulerbuzz-page";
import { useTried } from "./tried";

const G = E.rulerbuzz;
const { status: STATUS, heard: HEARD } = G.play;
const scene = () => screen.findByRole("img", { name: G.view_scene });
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));
const behind = (ratio: string) => STATUS.behind.replace("{{ratio}}", ratio);

function reduceMotion(reduced: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));
}

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
  reduceMotion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the ruler on the table's edge", () => {
  it("draws the two rulers, their tips' ways and the tones of three materials, every equation explained", async () => {
    renderWithProviders(<RulerbuzzPage />);
    await scene();
    for (const name of [G.view_trace, G.view_tones]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(9);
    await says(`${STATUS.edge} ${HEARD.both}`);
  });

  it("loses its factor of four with the finger behind the edge", async () => {
    renderWithProviders(<RulerbuzzPage />);
    await scene();
    setSlider(G.play.gap, "1");
    await says(`${behind("3.70")} ${HEARD.both}`);
  });

  it("says when a ruler swings too slowly for a tone", async () => {
    renderWithProviders(<RulerbuzzPage />);
    await scene();
    setSlider(G.play.length, "25");
    await says(`${STATUS.edge} ${HEARD.short}`);
    act(() => fireEvent.click(screen.getByRole("radio", { name: G.play.polystyrene })));
    setSlider(G.play.thickness, "0.5");
    await says(`${STATUS.edge} ${HEARD.none}`);
  });

  it("sets up the wooden ruler and the finger half a centimetre back", async () => {
    renderWithProviders(<RulerbuzzPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(G.play.thickness)).toMatch(/^3/));
    act(() => fireEvent.click(buttons[4]));
    await says(`${behind("3.84")} ${HEARD.both}`);
    expect(sliderText(G.play.thickness)).toMatch(/^1/);
  });

  it("moves the rulers where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<RulerbuzzPage />);
    await scene();
    const whole = () => screen.getByTestId("ruler-whole").getAttribute("points");
    const first = whole();
    await waitFor(() => expect(whole()).not.toBe(first), { timeout: 60_000 });
  }, 180_000);

  it("greys the sound out where the browser has none", async () => {
    renderWithProviders(<RulerbuzzPage />);
    await scene();
    expect(screen.getByRole("switch", { name: E.play.sound })).toBeDisabled();
  });

  it("previews the two rulers, no controls", async () => {
    renderWithProviders(<RulerbuzzPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
