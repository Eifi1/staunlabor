/**
 * The page of the liquid that waits against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`): the views, every equation explained; both beakers waited out; the helper left out; the
 * check cases' "Set it up"; the run; and the preview.
 *
 * But for the run the page is read for a reader who asked for reduced motion, for whom a start shows the end at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { formatSig } from "@/shared/lib/format";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { IodineclockPage, IodineclockPreview } from "./iodineclock-page";
import { timeText } from "./iodineclock-views";
import { figures, REFERENCE, type Setup } from "./simulate/iodineclock";
import { useTried } from "./tried";

const G = E.iodineclock;
const STATUS = G.play.status;
const START: Setup = { ...REFERENCE, iodide: 21.1 };
const start = () => act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
const scene = () => screen.findByRole("img", { name: G.view_scene });
/** One of the page's status lines says it (the notice that nobody has checked it is one too). */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain(line));
const bothBlue = (setup: Setup) => STATUS.both.replace("{{ratio}}", formatSig(figures(setup).ratio, "en", 2));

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

describe("nothing, then blue", () => {
  it("draws the beakers, what goes on inside and the warmth's curve, every equation explained", async () => {
    renderWithProviders(<IodineclockPage />);
    await scene();
    expect(screen.getByLabelText(G.view_inside)).toBeInTheDocument();
    expect(screen.getByLabelText(G.view_warmth)).toBeInTheDocument();
    // Five in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    await says(STATUS.ready);
    expect(screen.queryByText(/✓\s97/)).not.toBeInTheDocument();
  });

  it("waits twice as long with half the iodide", async () => {
    renderWithProviders(<IodineclockPage />);
    await scene();
    start();
    await says(bothBlue(START));
    expect(screen.getByText(/✓\s97\ss/)).toBeInTheDocument();
    expect(screen.getByText(/✓\s193\ss/)).toBeInTheDocument();
  });

  it("starts anew with another mixture, and hardly waits without a helper", async () => {
    renderWithProviders(<IodineclockPage />);
    await scene();
    start();
    await says(bothBlue(START));
    setSlider(G.play.thiosulfate, 0);
    await says(STATUS.ready);
    start();
    const bare = { ...START, thiosulfate: 0 };
    await says(bothBlue(bare));
    expect(screen.getByText(`✓ ${timeText(figures(bare).wait_s, "en")}`.replace("\u00a0", " "))).toBeInTheDocument();
  });

  it("sets up the warm mixture of the report", async () => {
    renderWithProviders(<IodineclockPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(bothBlue({ ...REFERENCE, persulfate: 21.1, celsius: 39.85 }));
    expect(sliderText(G.play.persulfate)).toMatch(/^21\.1/);
    expect(screen.getByText(/✓\s54\ss/)).toBeInTheDocument();
  });

  it("runs where motion is welcome", async () => {
    reduceMotion(false);
    renderWithProviders(<IodineclockPage />);
    await scene();
    start();
    await says(STATUS.none);
    await waitFor(() => expect(screen.getByTestId("clock").textContent).not.toMatch(/^0\.0/), { timeout: 60_000 });
  }, 180_000);

  it("previews one beaker blue and one clear, no controls", async () => {
    renderWithProviders(<IodineclockPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText(/✓\s97\ss/)).toBeInTheDocument();
    expect(screen.queryByText(/✓\s193/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
