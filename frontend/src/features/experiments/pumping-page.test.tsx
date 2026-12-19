/**
 * The pumped pendulum's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the scene, the chart and the trick's two
 * charts, every equation explained, the pendulum let go at 10°; the reader's
 * own hand takes the rope in from 2 m to 1.9 m and gives it back; the automatic
 * hand makes the swing grow; at rest no pull starts it; the check cases' "Set
 * it up"; and the preview.
 *
 * The clock runs on faked animation frames, so a swing is read without waiting
 * for it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PumpingPage, PumpingPreview } from "./pumping-page";
import { TRICK_DEG, WINDOW_S } from "./pumping-views";

const P = E.pumping;
const S = P.play.status;
/** The play's line under the sliders. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .find((text) => text?.includes("°") || text === S.rest);
const scene = () => screen.findByRole("img", { name: P.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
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

describe("the pumped pendulum", () => {
  it("draws the pendulum, the chart and the trick's two charts, every equation explained", async () => {
    renderWithProviders(<PumpingPage />);
    await scene();
    expect(screen.getByRole("img", { name: P.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_tension })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_timing })).toBeInTheDocument();
    // Eight in the background, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
    expect(sliderText(P.play.share)).toMatch(/^5\.0\b/);
    expect(sliderText(P.play.length)).toMatch(/^2\.00\b/);
    expect(sliderText(P.play.start)).toMatch(/^10\b/);
    expect(sliderText(P.play.timing)).toMatch(/^0\b/);
    expect(screen.getByText(P.model.momentum_numbers)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
    // The trick's swing and the chart's window, as the captions and the numbers say.
    expect(TRICK_DEG).toBe(45);
    expect(WINDOW_S).toBe(20);
  });

  it("takes the rope in from 2 m to 1.9 m with the reader's hand and gives it back", async () => {
    renderWithProviders(<PumpingPage />);
    const drawn = await scene();
    expect(within(drawn).getByText("L = 2.00 m")).toBeInTheDocument();
    press(P.play.pull);
    expect(within(drawn).getByText("L = 1.90 m")).toBeInTheDocument();
    expect(within(drawn).getByText(P.play.rope_in)).toBeInTheDocument();
    press(P.play.give);
    expect(within(drawn).getByText("L = 2.00 m")).toBeInTheDocument();
    expect(within(drawn).getByText(P.play.rope_out)).toBeInTheDocument();
  });

  it("lets the automatic hand pump: the swing grows from 10°", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<PumpingPage />);
    await scene();
    pick(P.play.hand_auto);
    expect(screen.getByRole("button", { name: P.play.pull })).toBeDisabled();
    await frames(6000);
    const escaped = S.growing.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const growing = new RegExp(`^${escaped.replace(/\\\{\\\{\w+\\\}\\\}/g, "([\\d.]+)")}$`);
    await waitFor(() => expect(status()).toMatch(growing));
    const [, from, to] = growing.exec(status() ?? "") ?? [];
    expect(Number(from)).toBeGreaterThan(10);
    expect(Number(to)).toBeGreaterThan(Number(from));
  }, 30000);

  it("at rest, no pull starts the pendulum", async () => {
    renderWithProviders(<PumpingPage />);
    await scene();
    setSlider(P.play.start, "0");
    await waitFor(() => expect(status()).toBe(S.rest));
    press(P.play.pull);
    expect(status()).toBe(S.rest);
  });

  it("sets up the threshold and the Botafumeiro", async () => {
    renderWithProviders(<PumpingPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(sliderText(P.play.start)).toMatch(/^5\b/));
    expect(sliderText(P.play.share)).toMatch(/^1\.0\b/);
    expect(screen.getByRole("radio", { name: P.play.friction_on })).toBeChecked();
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(P.play.length)).toMatch(/^20\.60\b/));
    expect(sliderText(P.play.share)).toMatch(/^14\.1\b/);
    expect(sliderText(P.play.start)).toMatch(/^13\b/);
    expect(screen.getByRole("radio", { name: P.play.hand_auto })).toBeChecked();
  });

  it("previews the pendulum, no controls", async () => {
    renderWithProviders(<PumpingPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
