/**
 * Why one gets tired's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the pressure between its thresholds, the
 * week, the sleepiness and the lengths of sleep, every equation explained; five
 * o'clock and noon after a night without sleep; the nap, the night shifts and the
 * flight with their own sliders and the sleep after them; the check cases' "Set it
 * up"; and the preview.
 *
 * It is read for a reader who asked for reduced motion, for whom the hours wait
 * for the Run button, so no frame has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SleepPage, SleepPreview } from "./sleep-page";

const P = E.sleep;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line under the sliders: day and hour, awake or asleep, the pressure and its threshold. */
const status = () =>
  screen.getAllByRole("status").find((element) => /^Day \d/.test(element.textContent ?? ""))?.textContent;
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const front = () => screen.findByRole("img", { name: P.view_front });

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

describe("why one gets tired", () => {
  it("draws the pressure, the week, the sleepiness and the lengths, and explains every equation", async () => {
    renderWithProviders(<SleepPage />);
    await front();
    for (const view of [P.view_week, P.view_sleepy, P.view_length]) {
      expect(screen.getByRole("img", { name: view })).toBeInTheDocument();
    }
    // Five in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toMatch(/^Day 2, 07:15: awake for 0\.2 h\./);
    expect(screen.getByText(fill(P.play.habit, { bed: "22:57", wake: "07:00" }), { exact: false })).toBeInTheDocument();
    expect(sliderText(P.play.rise)).toMatch(/^18\.18\b/);
  });

  it("is 18 points over the threshold at five after a night without sleep and 3 at noon", async () => {
    renderWithProviders(<SleepPage />);
    await front();
    press(P.play.to_five);
    await waitFor(() =>
      expect(status()).toBe(
        fill(P.play.status.over, { day: "3", clock: "05:00", awake: "22.0", s: "73", mark: "55", over: "18" }),
      ),
    );
    press(P.play.to_noon);
    await waitFor(() =>
      expect(status()).toBe(
        fill(P.play.status.over, { day: "3", clock: "12:00", awake: "29.0", s: "82", mark: "79", over: "3" }),
      ),
    );
    press(P.play.to_five);
    await waitFor(() => expect(status()).toMatch(/^Day 4, 05:00: asleep\./));
  });

  it("asks only for what the chosen disturbance needs, and says the sleep after it", async () => {
    renderWithProviders(<SleepPage />);
    await front();
    expect(screen.getByRole("slider", { name: P.play.awake })).toBeInTheDocument();
    choose(P.play.whats.nap);
    await waitFor(() => expect(screen.getByRole("slider", { name: P.play.nap_at })).toBeInTheDocument());
    expect(screen.queryByRole("slider", { name: P.play.awake })).toBeNull();
    expect(screen.getByText(/on day 3 from 00:49/)).toBeInTheDocument();
    choose(P.play.whats.shift);
    await waitFor(() => expect(screen.getByText(/on day 3 from 06:00 to 10:27/)).toBeInTheDocument());
    choose(P.play.whats.flight);
    await waitFor(() => expect(screen.getByText(/on day 3 from 01:44 to 11:20/)).toBeInTheDocument());
    setSlider(P.play.zones, "-6");
    await waitFor(() => expect(screen.getByText(/on day 2 from 20:29 to 02:32/)).toBeInTheDocument());
    choose(P.play.whats.usual);
    await waitFor(() => expect(screen.queryByText(/^Afterwards|on day \d from/)).toBeNull());
  });

  it("wanders through the week without an inner clock", async () => {
    renderWithProviders(<SleepPage />);
    await front();
    choose(P.play.whats.usual);
    setSlider(P.play.swing, "0");
    await waitFor(() => expect(screen.getByText(P.play.wanders)).toBeInTheDocument());
    expect(sliderText(P.play.swing)).toMatch(/^0\b/);
  });

  it("sets a check case up: the sleep after the first night shift, at the waking", async () => {
    renderWithProviders(<SleepPage />);
    await front();
    const cases = E.checks.cases.sleep;
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[Object.keys(cases).indexOf("engineers")]));
    await waitFor(() => expect(status()).toMatch(/^Day 3, 10:24: asleep\./));
    expect(screen.getByRole("slider", { name: P.play.nights })).toBeInTheDocument();
  });

  it("shows the pressure alone in the overview", async () => {
    renderWithProviders(<SleepPreview paused />);
    await front();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
