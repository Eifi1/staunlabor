/**
 * The whirling string's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the string, the chart and the shapes,
 * every equation explained; the string at rest, nearly straight; turned up by
 * the speed's slider, out in one part at 22 turns a minute, in two at 56, in
 * three at 89.5; the motor run up on faked frames; one ball alone; the check
 * cases' "Set it up" for the third shape and Kolodner's speed; and the preview.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WhirlPage, WhirlPreview } from "./whirl-page";

const W = E.whirl;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The play's line under the sliders: how the string hangs or flies out. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.textContent?.startsWith("The string"))?.textContent;
const side = () => screen.findByRole("img", { name: W.view_side });

afterEach(() => {
  vi.useRealTimers();
});

describe("the whirling string", () => {
  it("draws the string, the chart and the shapes, every equation explained, the string at rest", async () => {
    mockExperiments();
    renderWithProviders(<WhirlPage />);
    await side();
    expect(screen.getByRole("img", { name: W.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: W.view_modes })).toBeInTheDocument();
    // Seven in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(fill(W.play.status.still, { r: "2" }));
    expect(screen.getByText(W.model.linear_numbers)).toBeInTheDocument();
    expect(screen.getByText(W.sweet.numbers)).toBeInTheDocument();
    expect(screen.getAllByText(fill(W.trick.speed, { rpm: "50.6" })).length).toBeGreaterThan(0);
  });

  it("turned up by the slider, flies out in one part at 22 turns a minute, two at 56, three at 89.5", async () => {
    mockExperiments();
    renderWithProviders(<WhirlPage />);
    await side();
    setSlider(W.play.speed, 22);
    await waitFor(() => expect(status()).toBe(fill(W.play.status.parts_1, { r: "54" })));
    setSlider(W.play.speed, 56);
    await waitFor(() => expect(status()).toBe(fill(W.play.status.parts_2, { r: "28" })));
    setSlider(W.play.speed, 89.5);
    await waitFor(() => expect(status()).toBe(fill(W.play.status.parts_3, { r: "26" })));
    setSlider(W.play.speed, 120);
    await waitFor(() => expect(status()).toContain("The string hangs nearly straight"));
  });

  it("runs the motor up on faked frames: out in one part after 2.2 s at 10 turns a minute a second", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    mockExperiments();
    renderWithProviders(<WhirlPage />);
    await side();
    act(() => fireEvent.click(screen.getByRole("radio", { name: W.play.rate_10 })));
    act(() => fireEvent.click(screen.getByRole("button", { name: "Run" })));
    await act(async () => {
      vi.advanceTimersByTime(2200);
    });
    expect(status()).toContain("as a pendulum of one part");
    await act(async () => {
      vi.advanceTimersByTime(3300);
    });
    expect(status()).toContain("as a pendulum of two parts");
  });

  it("with one ball alone, the conical pendulum flies out at 35 turns a minute", async () => {
    mockExperiments();
    renderWithProviders(<WhirlPage />);
    await side();
    act(() => fireEvent.click(screen.getByRole("radio", { name: W.play.count_1 })));
    setSlider(W.play.speed, 35);
    await waitFor(() => expect(status()).toContain("as a pendulum of one part"));
  });

  it("sets up the third shape at 83.9 turns a minute and Kolodner's speed", async () => {
    mockExperiments();
    renderWithProviders(<WhirlPage />);
    await side();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(status()).toContain("as a pendulum of three parts"));
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(status()).toContain("as a pendulum of one part"));
  });

  it("previews the string turning, no controls", async () => {
    mockExperiments();
    renderWithProviders(<WhirlPreview paused />);
    expect(await side()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
