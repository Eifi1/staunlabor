/**
 * The page of the mains' frequency against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; 3 GW lost and brought back; the grid
 * without its second reserve; too much lost, until consumers are cut off; no reserve at all; the check
 * cases' "Set it up"; the run, which makes the wheel fall behind; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion, for whom a loss stands at
 * its end.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { MainsPage, MainsPreview } from "./mains-page";
import { useTried } from "./tried";

const G = E.mains;
const STATUS = G.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const click = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: G.view_scene });
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));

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

describe("the mains, fifty times a second", () => {
  it("draws the wheel and the bars, both charts and the trick's two grids, every equation explained", async () => {
    renderWithProviders(<MainsPage />);
    await scene();
    for (const name of [G.view_frequency, G.view_shares, G.view_masses]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(fill(STATUS.back, { low: "49.609", steady: "49.833" }));
    expect(screen.getByText(fill(G.scene.after, { s: "60" }))).toBeInTheDocument();
  });

  it("stays a sixth of a hertz low without the second reserve, a quarter of an hour on too", async () => {
    renderWithProviders(<MainsPage />);
    await scene();
    pick(G.play.second_off);
    await says(fill(STATUS.stays, { low: "49.609", steady: "49.833" }));
    pick(G.play.window_quarter);
    await waitFor(() => expect(screen.getByText(fill(G.scene.after, { s: "900" }))).toBeInTheDocument());
    expect(screen.getByText("49.833 Hz")).toBeInTheDocument();
    expect(screen.getByText(G.play.caption_quarter)).toBeInTheDocument();
    // So fast the spokes are not drawn.
    expect(screen.queryByTestId("wheel")).not.toBeInTheDocument();
  });

  it("cuts consumers off once twice as much is lost as the reserve holds", async () => {
    renderWithProviders(<MainsPage />);
    await scene();
    expect(screen.queryByTestId("cut-off")).not.toBeInTheDocument();
    for (let i = 0; i < 3; i++) click(G.play.more);
    await says(fill(STATUS.shed, { s: "19" }));
    expect(sliderText(G.play.missing)).toMatch(/^6/);
    expect(screen.getByRole("button", { name: G.play.more })).toBeDisabled();
    expect(screen.getByTestId("cut-off")).toBeInTheDocument();
    expect(screen.getByText(G.play.steady_none)).toBeInTheDocument();
  });

  it("without any reserve is held by its slower motors alone, or by the second reserve", async () => {
    renderWithProviders(<MainsPage />);
    await scene();
    setSlider(G.play.reserve, "0");
    await says(fill(STATUS.late, { low: "49.141" }));
    setSlider(G.play.missing, "2");
    pick(G.play.second_off);
    await says(fill(STATUS.loads, { low: "49.333", steady: "49.333" }));
    setSlider(G.play.missing, "0");
    await says(STATUS.none);
    expect(screen.getByText(G.scene.nothing)).toBeInTheDocument();
  });

  it("sets up the handbook's slack hour, and the reserve that is used up", async () => {
    renderWithProviders(<MainsPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await says(fill(STATUS.stays, { low: "49.220", steady: "49.818" }));
    expect(sliderText(G.play.load)).toMatch(/^150/);
    act(() => fireEvent.click(buttons[4]));
    await says(fill(STATUS.stays, { low: "49.398", steady: "49.667" }));
  });

  it("runs by itself where motion is welcome, the wheels first to pay and falling behind", async () => {
    reduceMotion(false);
    renderWithProviders(<MainsPage />);
    await scene();
    const wheel = () => screen.getByTestId("wheel").getAttribute("transform");
    const first = wheel();
    await waitFor(() => expect(wheel()).not.toBe(first), { timeout: 60_000 });
    expect(Number(screen.getByTestId("bar-wheels").getAttribute("width"))).toBeGreaterThan(0);
    expect(screen.queryByText(fill(G.scene.after, { s: "60" }))).not.toBeInTheDocument();
  }, 180_000);

  it("previews the first minute, no controls", async () => {
    renderWithProviders(<MainsPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText(fill(G.scene.after, { s: "4" }))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
