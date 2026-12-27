/**
 * The page that weighs the Earth against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the arm at rest at first; the lead on one side and then on the other, and the Earth
 * from both; a draught that spoils one side alone; a wire so soft that the ball touches the case; the turning points as they
 * pass; a check case's "Set it up"; and the preview.
 *
 * Mostly read for a reader who asked for reduced motion, who sees a run at its end at once; the frames are faked.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WeighearthPage, WeighearthPreview } from "./weighearth-page";

const W = E.weighearth;
const S = W.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: W.view_scene });
let reduced = true;

beforeEach(() => {
  reduced = true;
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  mockExperiments();
  // jsdom has no matchMedia; here it answers as the browser of a reader who asked for reduced motion, or did not.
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
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("weighing the Earth", () => {
  it("starts with the arm at rest and the lead crosswise, every equation explained", async () => {
    renderWithProviders(<WeighearthPage />);
    expect(await scene()).toBeInTheDocument();
    for (const label of [W.view_trace, W.view_aside]) expect(screen.getByLabelText(label)).toBeInTheDocument();
    // Four in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(S.rest);
  });

  it("reads one side, then the other, and gives the Earth's density and mass", async () => {
    renderWithProviders(<WeighearthPage />);
    await scene();
    pick(W.play.side_a);
    expect(status()).toContain(fill(S.one, { place: "−3.8" }));
    pick(W.play.side_b);
    expect(status()).toContain(fill(S.both, { way: "7.6", density: "5.49", mass: "5.95" }));
  });

  it("stands beside the middle in a draught, which drops out of both sides", async () => {
    renderWithProviders(<WeighearthPage />);
    await scene();
    setSlider(W.play.push, "20");
    expect(status()).toContain(fill(S.pushed, { way: "0.5" }));
    pick(W.play.side_a);
    pick(W.play.side_b);
    expect(status()).toContain(fill(S.both, { way: "7.6", density: "5.49", mass: "5.95" }));
  });

  it("gives no reading where the ball rests against the case, as with Cavendish's first wire", async () => {
    renderWithProviders(<WeighearthPage />);
    await scene();
    setSlider(W.play.swing, "29.4");
    pick(W.play.side_b);
    expect(status()).toContain(S.touches);
  });

  it("counts the turning points while the arm swings, for a reader who takes motion", async () => {
    reduced = false;
    renderWithProviders(<WeighearthPage />);
    await scene();
    pick(W.play.side_b);
    expect(status()).toContain(fill(S.swings, { n: "0" }));
    // Half a swing takes three seconds here; the frames are run in small steps.
    for (let k = 0; k < 40; k++) {
      await act(async () => {
        vi.advanceTimersByTime(100);
      });
    }
    expect(status()).toContain(fill(S.swings, { n: "1" }));
  });

  it("sets up a check case with both sides read", async () => {
    renderWithProviders(<WeighearthPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toContain(fill(S.both, { way: "7.6", density: "5.49", mass: "5.95" })));
  });

  it("previews the arm swinging, no controls", async () => {
    renderWithProviders(<WeighearthPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
