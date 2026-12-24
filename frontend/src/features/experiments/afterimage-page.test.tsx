/**
 * The afterimage's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the cross, the charts, every equation
 * explained; nothing starts by itself and the answer waits; a whole run, whose
 * end brings it; a pause; another cross and a shorter stare; the wall; the
 * check cases' "Set it up"; and the preview.
 *
 * The browser's frames are stepped by hand, so no test waits for the stare.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, showAnswer, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { AfterimagePage, AfterimagePreview } from "./afterimage-page";

const A = E.afterimage;
const S = A.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(fill(line, values)),
  );
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const cross = () => screen.findByRole("img", { name: A.view_cross });
const answer = (from: string, to: string, cones: string, percent: string) =>
  fill(A.play.answer, { cross: from, after: to, cones, percent });

/** Steps the browser's frames by hand: `run(s)` plays `s` seconds, twenty frames each:
 *  the kit's loop counts a longer frame as 50 ms. */
function frames() {
  let next: FrameRequestCallback | null = null;
  let now = 1000;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    next = callback;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    next = null;
  });
  return (seconds: number) => {
    for (let i = 0; i < Math.round(20 * seconds); i += 1) {
      act(() => {
        const callback = next;
        next = null;
        now += 50;
        callback?.(now);
      });
    }
  };
}

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the colour that is not there", () => {
  it("draws the cross and the charts, every equation explained, and gives nothing away", async () => {
    renderWithProviders(<AfterimagePage />);
    await cross();
    for (const name of [A.view_time, A.view_cones, A.view_hues]) {
      expect(screen.getByRole("img", { name })).toBeInTheDocument();
    }
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.ready, { s: "20" });
    expect(screen.queryByRole("img", { name: A.view_guess })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: E.frame.show })).toBeInTheDocument();
  });

  it("shows the cross for twenty seconds, then only grey, and at the end the model's guess", async () => {
    const run = frames();
    renderWithProviders(<AfterimagePage />);
    await cross();
    press(PLAY.start);
    run(10);
    await says(S.stare);
    expect(screen.getByRole("img", { name: A.view_cross })).toBeInTheDocument();
    run(12);
    await says(S.blank);
    expect(screen.getByRole("img", { name: A.view_blank })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: A.view_guess })).not.toBeInTheDocument();
    run(20);
    await says(S.done);
    expect(screen.getByRole("img", { name: A.view_guess })).toBeInTheDocument();
    expect(screen.getByText(answer(A.play.names.green, A.play.names.pink, A.cones.short, "27"))).toBeInTheDocument();
    // From the end a new run begins with the cross again.
    press(PLAY.start);
    run(1);
    await says(S.stare);
  });

  it("can be paused, and starts again from the cross", async () => {
    const run = frames();
    renderWithProviders(<AfterimagePage />);
    await cross();
    press(PLAY.start);
    run(22);
    await says(S.blank);
    press(PLAY.pause);
    await says(S.paused);
    press(PLAY.restart);
    await says(S.ready, { s: "20" });
    expect(screen.getByRole("img", { name: A.view_cross })).toBeInTheDocument();
  });

  it("expects blue after orange, not the opposite colour", async () => {
    renderWithProviders(<AfterimagePage />);
    await cross();
    showAnswer();
    act(() => fireEvent.click(screen.getByRole("radio", { name: A.play.names.orange })));
    await waitFor(() => expect(sliderText(A.play.hue)).toMatch(/^45\b/));
    expect(screen.getByText((text) => text.startsWith(`Cross: ${A.play.names.orange}.`)).textContent).toContain(
      `: ${A.play.names.blue},`,
    );
  });

  it("takes a shorter stare and another wall", async () => {
    renderWithProviders(<AfterimagePage />);
    await cross();
    setSlider(A.play.stare, "5");
    await says(S.ready, { s: "5" });
    setSlider(A.play.wall, "4");
    await waitFor(() => expect(sliderText(A.play.wall)).toMatch(/^4/));
  });

  it("sets up the measured orange with its answer", async () => {
    renderWithProviders(<AfterimagePage />);
    await cross();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await says(S.ready, { s: "30" });
    expect(sliderText(A.play.hue)).toMatch(/^45\b/);
    expect(screen.getByRole("img", { name: A.view_guess })).toBeInTheDocument();
  });

  it("previews the green cross beside its afterimage", async () => {
    renderWithProviders(<AfterimagePreview />);
    expect(await screen.findByRole("img", { name: A.view_preview })).toBeInTheDocument();
  });
});
