/**
 * The pendulum with a free disc's page against a mocked engine whose answer is
 * the real engine's (`src/test/experiments.ts`): the scene, the chart and the
 * trick's two charts, every equation explained, the left disc free and the
 * right one clamped, 1.463 s against 1.603 s; at rest a throw costs nothing;
 * waiting for the bottom the clutch closes there and the swing keeps 83.3 %;
 * the free pendulum half a swing ahead after 9 s; the check cases' "Set it
 * up"; and the preview.
 *
 * The clock runs on faked animation frames, so a swing is read without waiting
 * for it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ClutchPage, ClutchPreview } from "./clutch-page";
import { DRIFT_MOST_S, WINDOW_S } from "./clutch-views";

const P = E.clutch.play;
const S = P.status;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [k, v]) => out.replace(`{{${k}}}`, v), text);
/** The play's line under the sliders. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent ?? "")
    .find((text) => text.includes(P.side.left) || text.includes(P.side.right) || text === S.both_free);
const scene = () => screen.findByRole("img", { name: E.clutch.view_scene });
const radios = (group: string) => within(screen.getByRole("radiogroup", { name: group }));
const pick = (group: string, name: string) => act(() => fireEvent.click(radios(group).getByRole("radio", { name })));
const frames = async (ms: number) => {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
};

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the pendulum with a free disc", () => {
  it("draws both pendulums, the chart and the trick's two charts, every equation explained", async () => {
    renderWithProviders(<ClutchPage />);
    await scene();
    expect(screen.getByRole("img", { name: E.clutch.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: E.clutch.view_period })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: E.clutch.view_drift })).toBeInTheDocument();
    // Seven in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(sliderText(P.radius)).toMatch(/^35\b/);
    expect(sliderText(P.at)).toMatch(/^50\b/);
    expect(sliderText(P.disc_mass)).toMatch(/^3\.00\b/);
    expect(sliderText(P.rod_mass)).toMatch(/^0\.50\b/);
    expect(sliderText(P.start)).toMatch(/^20\b/);
    expect(screen.getByText(E.clutch.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(E.clutch.model.period_numbers)).toBeInTheDocument();
    expect(WINDOW_S).toBe(15);
    expect(DRIFT_MOST_S).toBe(40);
  });

  it("starts the left disc free and the right one clamped: 1.463 s against 1.603 s", async () => {
    renderWithProviders(<ClutchPage />);
    const drawn = await scene();
    expect(radios(P.left_disc).getByRole("radio", { name: P.free })).toBeChecked();
    expect(radios(P.right_disc).getByRole("radio", { name: P.clamped })).toBeChecked();
    expect(within(drawn).getByText(P.label_free)).toBeInTheDocument();
    expect(within(drawn).getByText(P.label_clamped)).toBeInTheDocument();
    expect(within(drawn).getAllByText(fill(P.label_swing, { deg: "20.0" }))).toHaveLength(2);
    expect(screen.getByText("1.463")).toBeInTheDocument();
    expect(screen.getByText("1.603")).toBeInTheDocument();
    expect(status()).toBe(fill(S.start, { side: P.side.left }));
  });

  it("at rest a throw costs nothing; waiting for the bottom the swing keeps 83.3 %", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<ClutchPage />);
    await scene();
    // No frame has run yet: both hang at 20°, at rest.
    pick(P.left_disc, P.clamped);
    expect(status()).toBe(fill(S.clamp, { side: P.side.left, pct: "100.0" }));
    pick(P.left_disc, P.free);
    pick(P.wait, P.wait_bottom);
    pick(P.left_disc, P.clamped);
    expect(within(await scene()).getByText(P.label_free_waiting)).toBeInTheDocument();
    expect(status()).toBe(fill(S.waiting, { side: P.side.left }));
    await frames(600);
    await waitFor(() => expect(status()).toBe(fill(S.clamp, { side: P.side.left, pct: "83.3" })));
  }, 30000);

  it("runs the free pendulum half a swing ahead in 9 s", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<ClutchPage />);
    await scene();
    await frames(9000);
    await waitFor(() => expect(status()).toBe(fill(S.ahead, { side: P.side.left, n: "0.5" })));
    const measured = screen.getAllByText("1.463");
    expect(measured.length).toBeGreaterThanOrEqual(2);
  }, 30000);

  it("sets up the bottom's case and the bar in the lab", async () => {
    renderWithProviders(<ClutchPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(radios(P.wait).getByRole("radio", { name: P.wait_bottom })).toBeChecked());
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(P.at)).toMatch(/^95\b/));
    expect(sliderText(P.radius)).toMatch(/^5\b/);
    expect(sliderText(P.disc_mass)).toMatch(/^1\.61\b/);
    expect(sliderText(P.rod_mass)).toMatch(/^1\.33\b/);
    expect(sliderText(P.start)).toMatch(/^5\b/);
    expect(radios(P.left_disc).getByRole("radio", { name: P.clamped })).toBeChecked();
    expect(screen.getByText("1.867")).toBeInTheDocument();
  });

  it("previews the two pendulums, no controls", async () => {
    renderWithProviders(<ClutchPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
