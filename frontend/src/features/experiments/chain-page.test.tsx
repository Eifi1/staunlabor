/**
 * The chain fountain's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the beaker, the chart and the link,
 * every equation explained, the chain at rest at first and its final height
 * held; let go, the beaker empty after 14.0 s with the chain 15.6 cm above it;
 * beads on threads sliding over the rim; the answer asked for; the check
 * cases' "Set it up"; and the preview.
 *
 * The clock runs on faked animation frames, so a run of fourteen seconds is
 * read without waiting for it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ChainPage, ChainPreview } from "./chain-page";
import { useTried } from "./tried";

const C = E.chain;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.split(`{{${key}}}`).join(value), line);
/** The play's line under the sliders: where the chain is. */
const status = () =>
  screen.getAllByRole("status").find((element) => element.textContent?.includes("beaker"))?.textContent;
const scene = () => screen.findByRole("img", { name: C.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const frames = async (ms: number) => {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
};
const answer = (h: string) => fill(C.play.answer, { drop: "1.00", h });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the chain fountain", () => {
  it("draws the beaker, the chart and the link, every equation explained, the chain at rest and its height held", async () => {
    renderWithProviders(<ChainPage />);
    await scene();
    expect(screen.getByRole("img", { name: C.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_trick })).toBeInTheDocument();
    // Six in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toBe(fill(C.play.status.ready, { drop: "1.00" }));
    expect(sliderText(C.play.drop)).toMatch(/^1\.00\b/);
    expect(sliderText(C.play.alpha)).toMatch(/^0\.12\b/);
    expect(sliderText(C.play.beta)).toMatch(/^0\.11\b/);
    expect(sliderText(C.play.length)).toMatch(/^50\b/);
    expect(screen.getByRole("button", { name: E.frame.show })).toBeInTheDocument();
    expect(screen.queryByText(answer("15.6"))).not.toBeInTheDocument();
    expect(screen.getByText(C.model.numbers)).toBeInTheDocument();
    expect(screen.getByText(C.sweet.numbers)).toBeInTheDocument();
  });

  it("lets the chain go: the beaker is empty after 14.0 s, the chain 15.6 cm above it", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<ChainPage />);
    await scene();
    press("Start");
    expect(screen.getByText(answer("15.6"))).toBeInTheDocument();
    await frames(1000);
    expect(status()).toMatch(/^After 1\.0 s the chain stands \d+\.\d cm above the beaker/);
    await frames(14_000);
    await waitFor(() => expect(status()).toBe(fill(C.play.status.empty, { t: "14.0", h: "15.6", down: "3.57" })));
  }, 30000);

  it("makes no fountain of beads on threads: the chain slides over the rim", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<ChainPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: C.play.chain_threads })));
    await waitFor(() => expect(sliderText(C.play.alpha)).toMatch(/^0\.00\b/));
    press("Start");
    await frames(2000);
    expect(status()).toMatch(
      /^After 2\.0 s the chain runs at 3\.\d\d m\/s\. Without the beaker's push it does not rise/,
    );
  }, 30000);

  it("gives the answer when asked: 15.6 cm above a beaker 1 m up", async () => {
    renderWithProviders(<ChainPage />);
    await scene();
    showAnswer();
    expect(await screen.findByText(answer("15.6"))).toBeInTheDocument();
  });

  it("sets up the three-bead link, a fifth of the drop", async () => {
    renderWithProviders(<ChainPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(C.play.alpha)).toMatch(/^0\.17\b/));
    expect(sliderText(C.play.beta)).toMatch(/^0\.00\b/);
    expect(sliderText(C.play.length)).toMatch(/^200\b/);
    expect(await screen.findByText(answer("20.0"))).toBeInTheDocument();
  });

  it("previews the chain let go, no controls", async () => {
    renderWithProviders(<ChainPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
