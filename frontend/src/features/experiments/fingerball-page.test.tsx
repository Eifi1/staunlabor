/**
 * The ball on a fingertip's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the ball, the run's chart and the trick's, every equation explained; the page's ball slipping
 * off after 9.0 s, a solid one at once, one that nothing rubs still there after a minute; the check cases' "Set it up";
 * and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FingerballPage, FingerballPreview } from "./fingerball-page";

const F = E.fingerball;
const P = F.play;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{{${key}}}`, value), text);
const scene = () => screen.findByRole("img", { name: F.view_scene });
const status = () => screen.getAllByRole("status").find((s) => /°/.test(s.textContent ?? ""))?.textContent;
const frames = async (ms: number) => {
  for (let left = ms; left > 0; left -= 500) {
    await act(async () => {
      vi.advanceTimersByTime(Math.min(500, left));
    });
  }
};
const realTime = () => act(() => fireEvent.click(screen.getByRole("radio", { name: E.play.speeds["1"] })));

// Only the animation frames are faked, so the twin's clock moves only as far as a test advances it.
beforeEach(() => {
  mockExperiments();
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the ball on a fingertip", () => {
  it("draws the ball, its run and the trick, every equation explained", async () => {
    renderWithProviders(<FingerballPage />);
    await scene();
    expect(screen.getByRole("img", { name: F.view_chart })).toBeInTheDocument();
    expect(await screen.findByRole("img", { name: F.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, five check cases.
    await waitFor(() => expect(legends()).toHaveLength(12));
    expect(status()).toBe(fill(P.status.now, { t: "0.0", spin: "8.0", least: "5.8", lean: "2.0" }));
  });

  it("slips off after 9.0 s, still at 5.4 turns a second and leaning by 27 degrees", async () => {
    renderWithProviders(<FingerballPage />);
    await scene();
    realTime();
    await frames(9_500);
    const fell = { t: "9.0", spin: "5.4", least: "5.8", lean: "26.7" };
    await waitFor(() => expect(status()).toBe(fill(P.status.fell, fell)));
  });

  it("slips off within a second when it is solid, which would need 8.8 turns a second", async () => {
    renderWithProviders(<FingerballPage />);
    await scene();
    realTime();
    act(() => fireEvent.click(screen.getByRole("radio", { name: P.solid })));
    await frames(1_500);
    const fell = { t: "0.8", spin: "7.6", least: "8.8", lean: "26.2" };
    await waitFor(() => expect(status()).toBe(fill(P.status.fell, fell)));
    expect(screen.getByText(P.shell_tile)).toBeInTheDocument();
  });

  it("says so where it slips off while it still spins faster than small leans need", async () => {
    renderWithProviders(<FingerballPage />);
    await scene();
    expect(screen.queryByText(P.slips_before)).not.toBeInTheDocument();
    setSlider(P.spin, "6");
    setSlider(P.lean, "10");
    await waitFor(() => expect(screen.getByText(P.slips_before)).toBeInTheDocument());
  });

  it("stays the whole minute when nothing rubs", { timeout: 180_000 }, async () => {
    renderWithProviders(<FingerballPage />);
    await scene();
    realTime();
    setSlider(P.patch, "0");
    await waitFor(() => expect(screen.getByText(P.never)).toBeInTheDocument());
    expect(screen.getByText(P.not_in_a_minute)).toBeInTheDocument();
    await frames(61_000);
    const stays = { t: "60.0", spin: "8.0", least: "5.8", lean: "2.1" };
    await waitFor(() => expect(status()).toBe(fill(P.status.stays, stays)), { timeout: 60_000 });
  });

  it("sets up the check cases' balls", async () => {
    renderWithProviders(<FingerballPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(screen.getByRole("radio", { name: P.solid })).toBeChecked());
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(sliderText(P.tip)).toMatch(/^0\.0/));
    expect(screen.getByRole("radio", { name: P.shell })).toBeChecked();
  });

  it("previews the ball slipping off, no controls", async () => {
    renderWithProviders(<FingerballPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
