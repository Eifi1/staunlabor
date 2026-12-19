/**
 * The tippe top's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the top from the side, the tilt's chart
 * and the trick's, every equation explained; spun at 15.9 turns a second, level
 * after 1.14 s and on its head after 12 s, 10.0 mm higher, turning backwards
 * about its own axis; spun at 5, still upright; the three kinds of shape; the
 * check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { TippePage, TippePreview } from "./tippe-page";

const T = E.tippe;
const P = T.play;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{{${key}}}`, value), text);
const scene = () => screen.findByRole("img", { name: T.view_scene });
const status = () => screen.getAllByRole("status").find((s) => /°/.test(s.textContent ?? ""))?.textContent;
const frames = async (ms: number) => {
  for (let left = ms; left > 0; left -= 500) {
    await act(async () => {
      vi.advanceTimersByTime(Math.min(500, left));
    });
  }
};
const fake = () => vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });

// Only the animation frames are faked, so the twin's clock moves only as far as a test advances it.
beforeEach(() => {
  mockExperiments();
  fake();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the tippe top", () => {
  it("draws the top, the tilt and the trick, every equation explained, spun as Cohen's", async () => {
    renderWithProviders(<TippePage />);
    await scene();
    expect(screen.getByRole("img", { name: T.view_chart })).toBeInTheDocument();
    expect(await screen.findByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Six in the model, one in how it is computed, six check cases.
    await waitFor(() => expect(legends()).toHaveLength(13));
    expect(status()).toBe(fill(P.status.now, { t: "0.00", tilt: "6", h: "20.0" }));
    expect(screen.getByText(P.kind.turns)).toBeInTheDocument();
    expect(screen.getByText(T.model.numbers)).toBeInTheDocument();
    expect(screen.getByText(T.sweet.numbers)).toBeInTheDocument();
  });

  it("spun at 15.9 turns a second, lies level after 1.14 s and stands on its head, turning backwards", async () => {
    renderWithProviders(<TippePage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: E.play.speeds["1"] })));
    await frames(12_500);
    const over = { t: "12.00", tilt: "175", h: "30.0", half: "1.14", rise: "10.0", own: "−10.5" };
    await waitFor(() => expect(status()).toBe(fill(P.status.over, over)));
  });

  it("spun at 5 turns a second, stays upright", async () => {
    renderWithProviders(<TippePage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: E.play.speeds["1"] })));
    setSlider(P.spin, "5");
    await frames(12_500);
    await waitFor(() => expect(status()).toBe(fill(P.status.up, { t: "12.00", tilt: "10", h: "20.0" })));
  });

  it("names the kind of shape: never over below 1 − α, part way above 1 + α", async () => {
    renderWithProviders(<TippePage />);
    await scene();
    setSlider(P.ratio, "0.7");
    await waitFor(() => expect(screen.getByText(P.kind.stays)).toBeInTheDocument());
    expect(screen.getAllByText(P.never).length).toBeGreaterThan(0);
    setSlider(P.ratio, "1.3");
    await waitFor(() => expect(screen.getByText(P.kind.part)).toBeInTheDocument());
  });

  it("sets up Ueda's tops and the page's", async () => {
    renderWithProviders(<TippePage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toBe(fill(P.status.now, { t: "0.00", tilt: "6", h: "13.5" })));
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => expect(screen.getByText(P.kind.part)).toBeInTheDocument());
  });

  it("previews the top turning over, no controls", async () => {
    renderWithProviders(<TippePreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
