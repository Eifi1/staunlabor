/**
 * How long the coffee lasts' page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the body, the day's course and the
 * trick's drawing, every equation explained; the morning before the first cup,
 * bedtime with 68 mg and half the last cup; a long half-life, which leaves 155;
 * a day without coffee; "The usual day" setting the three cups back; the check
 * cases' "Set it up"; and the preview.
 *
 * It is read for a reader who asked for reduced motion, for whom the clock waits
 * for the Run button, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DosePage, DosePreview } from "./dose-page";

const P = E.dose;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: how much is in the body and what it means. */
const status = () =>
  screen.getAllByRole("status").find((element) => /body|drunk|coffee/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const body = () => screen.findByRole("img", { name: P.view_body });

beforeEach(() => {
  mockExperiments();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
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
  vi.unstubAllGlobals();
});

describe("how long the coffee lasts", () => {
  it("draws the body, the day and the trick and explains every equation", async () => {
    renderWithProviders(<DosePage />);
    await body();
    for (const view of [P.view_course, P.view_trick]) {
      expect(screen.getByRole("img", { name: view })).toBeInTheDocument();
    }
    // Three in the model, two at the peak, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toBe(fill(P.play.status.before, { clock: "06:00", first: "07:00" }));
    expect(sliderText(P.play.mg)).toMatch(/^90\b/);
    expect(sliderText(P.play.half)).toMatch(/^4\b/);
    expect(screen.getByText(P.model.curve_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("leaves 68 mg at bedtime, half of the last cup", async () => {
    renderWithProviders(<DosePage />);
    await body();
    press(P.play.to_bed);
    await waitFor(() =>
      expect(status()).toBe(fill(P.play.status.bed, { bed: "23:00", mg: "68", level: "1.46", share: "50" })),
    );
  });

  it("holds 155 mg at bedtime where the half-life is 11.5 hours", async () => {
    renderWithProviders(<DosePage />);
    await body();
    setSlider(P.play.half, "11.5");
    press(P.play.to_bed);
    await waitFor(() => expect(status()).toMatch(/155 mg in the body/));
    expect(status()).toMatch(/79 % of the last cup/);
    press(P.play.as_usual);
    await waitFor(() => expect(sliderText(P.play.half)).toMatch(/^4\b/));
  });

  it("says when nothing was drunk at all", async () => {
    renderWithProviders(<DosePage />);
    await body();
    setSlider(P.play.cups, "0");
    await waitFor(() => expect(status()).toBe(fill(P.play.status.dry, { clock: "06:00" })));
    press(P.play.to_bed);
    await waitFor(() => expect(status()).toBe(fill(P.play.status.dry, { clock: "23:00" })));
    press(P.play.as_usual);
    await waitFor(() => expect(sliderText(P.play.cups)).toMatch(/^3\b/));
  });

  it("runs over the hundred milligrams in the evening and under them before bed", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    try {
      renderWithProviders(<DosePage />);
      await body();
      // Three hours a second from 06:00: four and a half seconds are 19:30, just past the third cup.
      act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
      await act(async () => void vi.advanceTimersByTime(4500));
      expect(status()).toMatch(/more than a cup of 100 mg/);
      await act(async () => void vi.advanceTimersByTime(1000));
      expect(status()).toMatch(/less than a cup of 100 mg/);
    } finally {
      vi.useRealTimers();
    }
  });

  it("sets up the afternoon cup of the checks", async () => {
    renderWithProviders(<DosePage />);
    await body();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(P.play.cups)).toMatch(/^1\b/));
    expect(sliderText(P.play.first)).toMatch(/^16\b/);
    expect(status()).toMatch(/28 mg in the body/);
  });

  it("previews the body, no controls", async () => {
    renderWithProviders(<DosePreview paused />);
    expect(await body()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
