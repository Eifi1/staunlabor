/**
 * The high jumper's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained, open over the bar; the body stretched out and bent again; the bar too high, the folding too early and too late;
 * the low leap whose centre of mass stays below; the run; a check case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HighjumpPage, HighjumpPreview } from "./highjump-page";

const X = E.highjump;
const P = X.play;
const S = P.status;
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
const stays = (clear: string) => fill(S.stays, { clear });
const falls = (part: string, cm: string, clear: string) => fill(S.falls, { part, cm, clear });

beforeEach(() => {
  mockExperiments();
});

describe("backwards over the bar", () => {
  it("opens over the bar, three drawings, every equation explained", async () => {
    renderWithProviders(<HighjumpPage />);
    await scene();
    for (const name of [X.view_pass, X.view_bend]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(stays("2.31"));
    expect(status()).toContain(fill(S.above, { peak: "2.32", cm: "1" }));
    expect(sliderText(P.at)).toMatch(/^0\.00/);
  });

  it("knocks the bar off when stretched out, and clears it bent again", async () => {
    renderWithProviders(<HighjumpPage />);
    await scene();
    press(P.flat);
    expect(status()).toContain(falls(S.part.seat, "9", "2.20"));
    expect(status()).toContain(fill(S.above, { peak: "2.32", cm: "12" }));
    press(P.bent);
    expect(status()).toContain(stays("2.31"));
  });

  it("sits on the bar when it folds too early, and hits it with the feet when too late", async () => {
    renderWithProviders(<HighjumpPage />);
    await scene();
    setSlider(P.unbend, -0.1);
    expect(status()).toContain(falls(S.part.seat, "22", "2.07"));
    setSlider(P.unbend, 0.3);
    expect(status()).toContain(falls(S.part.toes, "22", "2.07"));
  });

  it("tells a bar just too high in tenths of a centimetre, and a low leap with the centre below", async () => {
    renderWithProviders(<HighjumpPage />);
    await scene();
    setSlider(P.bar, 2.32);
    expect(status()).toContain(falls(S.part.back, "0.6", "2.31"));
    setSlider(P.speed, 3.4);
    expect(status()).toContain(fill(S.below, { peak: "1.94", cm: "1" }));
  });

  it("runs from take-off, and goes back to it", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    try {
      renderWithProviders(<HighjumpPage />);
      await scene();
      press("Start");
      // A second at a quarter of the pace: from 0.45 s before the peak to some 0.2 s before it.
      for (let k = 0; k < 63; k += 1) act(() => void vi.advanceTimersByTime(16));
      expect(sliderText(P.at)).toMatch(/^[-−]0\.[12]/);
      press(PLAY.restart);
      expect(sliderText(P.at)).toMatch(/^[-−]0\.4/);
    } finally {
      vi.useRealTimers();
    }
  });

  it("sets a check case's straight body", async () => {
    renderWithProviders(<HighjumpPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(sliderText(P.bend)).toMatch(/^0/);
    expect(status()).toContain(falls(S.part.seat, "9", "2.20"));
  });

  it("previews the jump, no controls", async () => {
    renderWithProviders(<HighjumpPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
