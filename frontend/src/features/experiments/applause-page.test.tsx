/**
 * The applause's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the three
 * drawings, every equation explained; nobody in time at the start; a small hall that finds its beat at half the pace; what
 * the page says where nobody listens and of the fast pace; a new audience; the check cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, so the clock stands until Start is pressed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ApplausePage, ApplausePreview } from "./applause-page";

const X = E.applause;
const P = X.play;
const plain = (text: string | null | undefined) => (text ?? "").replace(/\u00a0/g, " ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const hall = () => screen.findByRole("img", { name: X.view_hall });
/** The page's own status line: the kit's figures have empty ones. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((line) => plain(line.textContent))
    .join("");
/** A figure's tile, by its label: everything it says. */
const tile = (label: string) => plain(screen.getByText(label).closest(".\\@container")?.textContent);

/** Runs `work` on faked frames, 50 ms for each of the `count` it is given. */
async function onFakedFrames(work: (frames: (count: number) => void) => void) {
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  try {
    work((count) => {
      for (let k = 0; k < count; k += 1) act(() => void vi.advanceTimersByTime(50));
    });
  } finally {
    vi.useRealTimers();
  }
}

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

describe("the applause that finds a beat", () => {
  it("opens with a thousand out of time, three drawings, every equation explained", async () => {
    renderWithProviders(<ApplausePage />);
    await hall();
    for (const name of [X.view_chart, X.view_trade]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(sliderText(P.heed)).toMatch(/^0\.65\b/);
    expect(sliderText(P.spread)).toMatch(/^14\.5\b/);
    expect(sliderText(P.rate)).toMatch(/^4\b/);
    expect(status()).toContain(P.status.start);
    expect(tile(P.limit_tile)).toContain("0.93");
  });

  it("halves the spread and the listening a beat needs with the pace", async () => {
    renderWithProviders(<ApplausePage />);
    await hall();
    expect(tile(P.spread_tile)).toContain("0.58");
    pick(P.modes.half);
    await waitFor(() => expect(tile(P.spread_tile)).toContain("0.29"));
    expect(tile(P.limit_tile)).toContain("0.46");
  });

  it("finds its beat at half the pace, and begins again with another audience", async () => {
    renderWithProviders(<ApplausePage />);
    await hall();
    pick("70");
    pick(P.modes.half);
    await onFakedFrames((frames) => {
      press("Start");
      // The seventy of the first draw are 80 % in time after some five seconds.
      frames(130);
      press("Pause");
    });
    expect(status()).toMatch(/The hall claps to one beat: 8\d % in time, at 2(\.0)? claps a second/);
    press(P.again);
    expect(status()).toContain(P.status.start);
  }, 180_000);

  it("says that no beat appears where nobody listens to the others", async () => {
    renderWithProviders(<ApplausePage />);
    await hall();
    setSlider(P.heed, 0);
    await waitFor(() => expect(status()).toContain(P.status.alone));
  });

  it("sets up the check cases: the researchers' seventy at one clap a second", async () => {
    renderWithProviders(<ApplausePage />);
    await hall();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(P.rate)).toMatch(/^1\b/));
    expect(screen.getByRole("radio", { name: "70" })).toBeChecked();
    expect(screen.getByRole("radio", { name: P.modes.half })).toBeChecked();
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(screen.getByRole("radio", { name: P.modes.fast })).toBeChecked());
  });

  it("previews the hall as it finds its beat, no controls", async () => {
    renderWithProviders(<ApplausePreview paused />);
    expect(await hall()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
