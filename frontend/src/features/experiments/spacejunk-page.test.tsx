/**
 * The space junk's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the band that settles, the one of 1999 that runs away, the tipping number by its
 * button; the crash that adds its pieces; the thousand years run to their end; no satellites; the check cases' "Set it
 * up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SpacejunkPage, SpacejunkPreview } from "./spacejunk-page";

const J = E.spacejunk;
const S = J.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: J.view_scene });
/** Types a number of satellites, as a reader does on a logarithmic track. */
const satellites = (value: number) => {
  const box = screen.getByRole("textbox", { name: J.play.satellites });
  act(() => fireEvent.change(box, { target: { value: String(value) } }));
  act(() => fireEvent.blur(box));
};

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("junk that makes junk", () => {
  it("draws the band, the years and the threshold, every equation explained, a band that settles at first", async () => {
    renderWithProviders(<SpacejunkPage />);
    await scene();
    expect(screen.getByRole("img", { name: J.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: J.view_limit })).toBeInTheDocument();
    // Three in the model, one in the trick, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.grows, { critical: "349", ceiling: "1,018" }));
  });

  it("runs away with the satellites of 1999, and from the tipping number on", async () => {
    renderWithProviders(<SpacejunkPage />);
    await scene();
    press(J.play.year_1999);
    expect(status()).toContain(fill(S.runaway, { satellites: "400", critical: "349" }));
    expect(screen.getByText(J.play.ceiling_none)).toBeInTheDocument();
    press(J.play.tip);
    expect(status()).toContain(fill(S.runaway, { satellites: "349", critical: "349" }));
    satellites(348);
    expect(status()).toContain("349");
    expect(screen.queryByText(J.play.ceiling_none)).not.toBeInTheDocument();
  });

  it("clears itself lower down, and has no satellite to break where there is none", async () => {
    renderWithProviders(<SpacejunkPage />);
    await scene();
    setSlider(J.play.altitude, 600);
    satellites(400);
    expect(status()).toContain(fill(S.shrinks, { critical: "6,197", ceiling: "104" }));
    satellites(0);
    expect(status()).toContain(S.empty);
    expect(screen.getByRole("button", { name: J.play.crash })).toBeDisabled();
  });

  it("adds the heavy pieces of two satellites with a crash, and goes back to the start", async () => {
    renderWithProviders(<SpacejunkPage />);
    await scene();
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press(J.play.crash);
    expect(screen.getByText("380")).toBeInTheDocument();
    // The crash changes neither the tipping number nor the ceiling.
    expect(status()).toContain(fill(S.grows, { critical: "349", ceiling: "1,018" }));
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    expect(screen.queryByText("380")).not.toBeInTheDocument();
  });

  it("runs a thousand years and stops there", async () => {
    renderWithProviders(<SpacejunkPage />);
    await scene();
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press(DEFAULT_PLAY_CONTROLS_LABELS.start);
    // One frame an `act`, so that each sees the last one's year: 25 seconds of them.
    for (let i = 0; i < 1700; i += 1) act(() => void vi.advanceTimersByTime(16));
    expect(screen.getByText(fill(J.scene.year, { year: "1000" }))).toBeInTheDocument();
    expect(screen.getByText("598")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.run })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: J.play.crash })).toBeDisabled();
  }, 180_000);

  it("sets up the check cases", async () => {
    renderWithProviders(<SpacejunkPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain(fill(S.grows, { critical: "997", ceiling: "318" }));
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(J.play.altitude)).toMatch(/^525\b/);
  });

  it("previews the band of 1999 filling up, no controls", async () => {
    renderWithProviders(<SpacejunkPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
