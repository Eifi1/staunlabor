/**
 * The page of the wind along the coast against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the cold water on its way, at the surface and
 * its strip; the wind turned and the coast moved to the other half of the earth; the days on faked frames; the check
 * cases' "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom the wind waits, but for the one test that lets it blow.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { UpwellingPage, UpwellingPreview } from "./upwelling-page";

const X = E.upwelling;
const S = X.play.status;
const DAYS = `${X.play.days} (${X.play.days_unit})`;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The kit's stat tiles have status regions of their own, so all of them are read together. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, value: string) => {
  const box = screen.getByRole("textbox", { name });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
const scene = () => screen.findByRole("img", { name: X.view_scene });
/** jsdom has no matchMedia; here it answers as the browser of a reader who did or did not ask for reduced motion. */
const motion = (reduced: boolean) =>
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

beforeEach(() => {
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the wind along the coast", () => {
  it("draws the section, the map and the spiral, every equation explained, the wind about to blow", async () => {
    renderWithProviders(<UpwellingPage />);
    await scene();
    for (const name of [X.view_map, X.view_spiral]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, one with the trick, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.start_out, { flow: "1.5" }));
  });

  it("brings the cold water up day by day and then sends its strip out to sea", async () => {
    renderWithProviders(<UpwellingPage />);
    await scene();
    typeIn(DAYS, "5");
    expect(status()).toContain(fill(S.rising, { day: "5.0", coast: "25.5", up: "10.2" }));
    typeIn(DAYS, "30");
    expect(status()).toContain(fill(S.up, { day: "30.0", front: "51.5" }));
    expect((await scene()).textContent).toContain(fill(X.view.strip, { front: "51.5" }));
  });

  it("drives the warm water ashore with the wind turned, and away again on the other half of the earth", async () => {
    renderWithProviders(<UpwellingPage />);
    await scene();
    typeIn(DAYS, "30");
    pick(X.play.to_south);
    expect(status()).toContain(fill(S.down, { day: "30.0", coast: "197.1" }));
    expect(screen.getByText(X.play.never)).toBeInTheDocument();
    pick(X.play.half_north);
    expect(status()).toContain(fill(S.up, { day: "30.0", front: "51.5" }));
    typeIn(`${X.play.wind} (m/s)`, "9");
    expect(screen.getByText(X.play.too_deep)).toBeInTheDocument();
  });

  it("lets the days pass and stops them once the reader is in their field", async () => {
    motion(false);
    // The frames are taken by hand: each call lets 50 ms pass.
    let now = 0;
    let id = 0;
    const waiting = new Map<number, FrameRequestCallback>();
    vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => {
      waiting.set(++id, call);
      return id;
    });
    vi.stubGlobal("cancelAnimationFrame", (gone: number) => void waiting.delete(gone));
    const pass = (frames: number) => {
      for (let k = 0; k < frames; k += 1) {
        const calls = [...waiting.values()];
        waiting.clear();
        now += 50;
        act(() => calls.forEach((call) => call(now)));
      }
    };
    const day = () => Number.parseFloat(sliderText(X.play.days) ?? "");
    renderWithProviders(<UpwellingPage />);
    await scene();
    pass(30);
    const reached = day();
    expect(reached).toBeGreaterThan(1);
    act(() => fireEvent.focus(screen.getByRole("textbox", { name: DAYS })));
    pass(10);
    expect(day()).toBe(reached);
  });

  it("sets up the day before the cold water is up and the strip after thirty days from its check cases", async () => {
    renderWithProviders(<UpwellingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    pick(X.play.to_south);
    act(() => fireEvent.click(buttons[2]));
    expect(status()).toContain(fill(S.rising, { day: "10.0", coast: "1.0", up: "10.2" }));
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain(fill(S.up, { day: "30.0", front: "51.5" }));
  });

  it("previews the sea with its cold strip, no controls", async () => {
    renderWithProviders(<UpwellingPreview paused />);
    expect((await scene()).textContent).toContain("25.5");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
