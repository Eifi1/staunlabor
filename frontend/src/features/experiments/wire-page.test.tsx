/**
 * The wire through the ice's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the block, the chart and the cut,
 * every equation explained; copper against stainless steel at the start, 24.3
 * times as fast, through in 6.8 minutes against 2.8 hours; the race run in
 * time-lapse until both are through and the block stays whole; a load under
 * Drake and Shreve's 1 bar; the check cases' "Set it up" for Telford and
 * Turner's wire and for the 1 bar; and the preview.
 *
 * The race is run on faked animation frames, as the coin sorter's sweep is.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WirePage, WirePreview } from "./wire-page";

const W = E.wire;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the sliders: who is through first, and what was measured. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.textContent?.includes("Drake"))?.textContent;
const scene = () => screen.findByRole("img", { name: W.view_scene });
const start = fill(W.play.status.left_faster, {
  left: W.play.materials.copper,
  right: W.play.materials.stainless,
  tl: "6.8 min",
  tr: "2.8 h",
  ratio: "24.3",
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the wire through the ice", () => {
  it("draws the block, the chart and the cut, every equation explained, copper 24 times as fast", async () => {
    mockExperiments();
    renderWithProviders(<WirePage />);
    await scene();
    expect(screen.getByRole("img", { name: W.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: W.view_cut })).toBeInTheDocument();
    // Five in the model, one in how it is computed, five check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toBe(`${start} ${W.play.status.fast}`);
    expect(screen.getByText(W.model.speed_numbers)).toBeInTheDocument();
    expect(screen.getByText(W.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(fill(W.trick.melts, { dt: "0.046" }))).toBeInTheDocument();
  });

  it("runs the race in time-lapse: copper through first, then stainless steel, and the block stays whole", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    mockExperiments();
    renderWithProviders(<WirePage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: W.play.lapse_3600 })));
    act(() => fireEvent.click(screen.getByRole("button", { name: "Run" })));
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText(fill(W.play.through, { time: "6.8 min" }))).toBeInTheDocument();
    expect(screen.queryByText(W.play.whole)).not.toBeInTheDocument();
    await act(async () => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByText(fill(W.play.through, { time: "2.8 h" }))).toBeInTheDocument();
    expect(screen.getByText(W.play.whole)).toBeInTheDocument();
  });

  it("under 1 bar at the foot, every wire measured was much slower", async () => {
    mockExperiments();
    renderWithProviders(<WirePage />);
    await scene();
    setSlider(W.play.load, "0.5");
    await waitFor(() => expect(status()).toContain(W.play.status.slow));
  });

  it("sets up Telford and Turner's steel wire and the load at 1 bar", async () => {
    mockExperiments();
    renderWithProviders(<WirePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[3]));
    const same = fill(W.play.status.same, { left: W.play.materials.steel, tl: "9.4 min" });
    await waitFor(() => expect(status()).toBe(`${same} ${W.play.status.fast}`));
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(status()).toContain(W.play.status.slow));
  });

  it("previews the race, no controls", async () => {
    mockExperiments();
    renderWithProviders(<WirePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
