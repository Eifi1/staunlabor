/**
 * The two threads' page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained, open on a slow pull's end with the upper thread torn; the jerk by its button; the pull by hand and typed; the light ball
 * whose lower thread snaps once more in a slower pull; a check case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { WhichthreadPage, WhichthreadPreview } from "./whichthread-page";

const X = E.whichthread;
const P = X.play;
/** A line of the catalogue with its values in. */
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Types a value into a slider's number field, which carries its unit in its name. */
const enter = (label: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${label} (${unit})` });
  fireEvent.change(box, { target: { value } });
  fireEvent.blur(box);
};
const SLOW = fill(P.status.upper, { time: "0.55", holds: "12", lower: "6.6" });
const JERK = fill(P.status.lower, { time: "0.050", holds: "12", upper: "6.5" });

beforeEach(() => {
  mockExperiments();
});

describe("which thread snaps", () => {
  it("opens on a slow pull's end, three drawings, every equation explained", async () => {
    renderWithProviders(<WhichthreadPage />);
    await scene();
    for (const name of [X.view_forces, X.view_border]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(SLOW);
  });

  it("goes through the pull by hand, from nothing to the snap", async () => {
    renderWithProviders(<WhichthreadPage />);
    await scene();
    setSlider(P.at, 0);
    expect(status()).toContain(fill(P.status.start, { weight: "4.9" }));
    setSlider(P.at, 50);
    expect(status()).toContain(fill(P.status.pulling, { time: "0.28", upper: "8.8", lower: "3.3", holds: "12" }));
    setSlider(P.at, 100);
    expect(status()).toContain(SLOW);
  });

  it("snaps the lower thread with a jerk, in a film of three seconds", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    try {
      renderWithProviders(<WhichthreadPage />);
      await scene();
      press(P.hands.jerk);
      expect(status()).toContain(fill(P.status.start, { weight: "4.9" }));
      for (let k = 0; k < 220; k += 1) act(() => void vi.advanceTimersByTime(16));
      expect(status()).toContain(JERK);
      press(PLAY.restart);
      expect(status()).toContain(fill(P.status.start, { weight: "4.9" }));
    } finally {
      vi.useRealTimers();
    }
  });

  it("snaps the lower thread of a light ball, then the upper, then the lower again, the slower one pulls", async () => {
    renderWithProviders(<WhichthreadPage />);
    await scene();
    setSlider(P.mass, 100);
    enter(P.pull, "s", "0.05");
    expect(status()).toContain("The lower thread snaps after 0.050");
    enter(P.pull, "s", "0.1");
    expect(status()).toContain(fill(P.status.upper, { time: "0.084", holds: "12", lower: "10.1" }));
    enter(P.pull, "s", "0.17");
    expect(status()).toContain(fill(P.status.again, { time: "0.170", upper: "11.8" }));
  });

  it("sets the lightest ball on a fishing line, a pull in the window of slower ones", async () => {
    renderWithProviders(<WhichthreadPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    expect(sliderText(P.mass)).toMatch(/^50/);
    expect(status()).toContain(fill(P.status.again, { time: "0.150", upper: "26.9" }));
  });

  it("previews the torn thread, no controls", async () => {
    renderWithProviders(<WhichthreadPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
