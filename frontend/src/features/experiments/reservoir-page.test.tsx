/**
 * The lake for a battery's page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the views and every equation explained;
 * the night lived off the lake; a lake too small, a pipe too narrow and a plant
 * that never stops; the lake set to fit; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ReservoirPage, ReservoirPreview } from "./reservoir-page";
import { useTried } from "./tried";

const R = E.reservoir;
const S = R.play.status;
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: R.view_scene });

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("a lake for a battery", () => {
  it("draws the views, every equation explained, the night lived off the lake", async () => {
    renderWithProviders(<ReservoirPage />);
    await scene();
    for (const name of [R.view_chart, R.view_trick]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, four in how it is computed, six check cases.
    expect(legends()).toHaveLength(14);
    expect(status()).toContain(S.down);
  });

  it("leaves all the town in the dark when the lake is empty by night, part of it when a plant runs", async () => {
    renderWithProviders(<ReservoirPage />);
    await scene();
    setSlider(R.play.fill, 0);
    await waitFor(() => expect(status()).toContain(S.dark));
    act(() => fireEvent.click(screen.getByRole("radio", { name: R.play.steady })));
    setSlider(R.play.supply, 50);
    await waitFor(() => expect(status()).toContain(S.empty));
  });

  it("pumps at night where a plant never stops, and leaves over what a full lake cannot take", async () => {
    renderWithProviders(<ReservoirPage />);
    await scene();
    act(() => fireEvent.click(screen.getByRole("radio", { name: R.play.steady })));
    await waitFor(() => expect(status()).toContain(S.up));
    setSlider(R.play.fill, 100);
    await waitFor(() => expect(status()).toContain(S.full));
  });

  it("finds the lake that is just enough, and none where the pipe is too narrow", async () => {
    renderWithProviders(<ReservoirPage />);
    await scene();
    press(R.play.fit);
    await waitFor(() => expect(sliderText(R.play.supply)).toMatch(/^113\b/));
    setSlider(R.play.pipe, 1);
    await waitFor(() => expect(status()).toContain(S.narrow_down));
    expect(screen.getByRole("button", { name: R.play.fit })).toBeDisabled();
    expect(screen.getByText(R.play.enough_none)).toBeInTheDocument();
  });

  it("sets up Nant de Drance and the plant that never stops", async () => {
    renderWithProviders(<ReservoirPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(R.play.head)).toMatch(/^323\b/));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(status()).toContain(S.up));
    expect(sliderText(R.play.supply)).toMatch(/^100\b/);
  });

  it("previews the town by day, the water on its way up, no controls", async () => {
    renderWithProviders(<ReservoirPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.getByText(R.play.going_up)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });

  it("runs on into the next day with the lake as the last one left it", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<ReservoirPage />);
    await scene();
    const day = (n: string) => new RegExp(`^${R.play.clock.replace("{{day}}", n).replace("{{time}}", "")}`);
    expect(screen.getByText(day("1"))).toBeInTheDocument();
    // An hour of the town a second: 24 of them, on faked frames.
    await act(async () => {
      vi.advanceTimersByTime(24_500);
    });
    expect(screen.getByText(day("2"))).toBeInTheDocument();
    expect(sliderText(R.play.fill)).toMatch(/^52\b/);
  }, 30_000);
});
