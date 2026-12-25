/**
 * The page of the power from the swell against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; the buoy too quick at the start, in step at the button,
 * at its stops with a weak brake, too slow in a short wave; the check cases' "Set it up"; the run; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { WavepowerPage, WavepowerPreview } from "./wavepower-page";

const G = E.wavepower;
const STATUS = G.play.status;
const scene = () => screen.findByRole("img", { name: G.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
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

describe("the power from the swell", () => {
  it("draws the buoy, the two heights and the widest strips, every equation explained, too quick at first", async () => {
    renderWithProviders(<WavepowerPage />);
    await scene();
    for (const name of [G.view_trace, G.view_capture]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the background, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(STATUS.quick, { own: "5.4", period: "8.0", wide: "1.5" }));
  });

  it("takes seven times as much in step, and more yet with the best brake", async () => {
    renderWithProviders(<WavepowerPage />);
    await scene();
    press(G.play.tune);
    await says(fill(STATUS.step, { wide: "10.8" }));
    expect(sliderText(G.play.draft)).toMatch(/^13\.8/);
    press(G.play.best);
    await says(fill(STATUS.step, { wide: "12.3" }));
  });

  it("says when the buoy has not enough way, and gives no power then", async () => {
    renderWithProviders(<WavepowerPage />);
    await scene();
    press(G.play.tune);
    setSlider(G.play.height, "3");
    await says(fill(STATUS.stops, { swing: "4.97" }));
    expect(screen.getByText("–", { selector: "text" })).toBeInTheDocument();
  });

  it("is too slow in a short wave once it is deep", async () => {
    renderWithProviders(<WavepowerPage />);
    await scene();
    press(G.play.tune);
    setSlider(G.play.period, "6");
    await waitFor(() =>
      expect(screen.getAllByRole("status").some((s) => s.textContent?.startsWith(STATUS.slow.split(":")[0]))).toBe(
        true,
      ),
    );
  });

  it("sets up the low wave that reaches the limit", async () => {
    renderWithProviders(<WavepowerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await says(fill(STATUS.step, { wide: "15.9" }));
    act(() => fireEvent.click(buttons[5]));
    await says(fill(STATUS.step, { wide: "12.3" }));
  });

  it("moves the buoy where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<WavepowerPage />);
    await scene();
    const place = () => screen.getByTestId("buoy").getAttribute("y");
    const first = place();
    await waitFor(() => expect(place()).not.toBe(first), { timeout: 60_000 });
  }, 180_000);

  it("previews the buoy in step, no controls", async () => {
    renderWithProviders(<WavepowerPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
