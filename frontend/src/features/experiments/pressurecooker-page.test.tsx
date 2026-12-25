/**
 * The pressure cooker's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; the locked pot done
 * at the start and the open one not; no extra pressure, larger cubes, Mont Blanc with its
 * warning; the film from cold until both are done; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PressurecookerPage, PressurecookerPreview } from "./pressurecooker-page";

const S = E.pressurecooker;
const P = S.play;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: S.view_pots });
const START = fill(P.status.sooner, { locked: "120.6", open: "100.0", quick: "4.5", slow: "10.3", times: "2.3" });

beforeEach(() => mockExperiments());

afterEach(() => {
  vi.useRealTimers();
});

describe("hotter than boiling", () => {
  it("draws the pots and both charts, every equation explained, only the locked pot done at first", async () => {
    renderWithProviders(<PressurecookerPage />);
    await scene();
    for (const name of [S.view_times, S.view_pieces]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(await screen.findByText(START)).toBeInTheDocument();
    expect(screen.getByText(fill(S.pots.done, { share: "90" }))).toBeInTheDocument();
    expect(screen.getByText(fill(S.pots.soft, { share: "21" }))).toBeInTheDocument();
  });

  it("makes both pots the same without extra pressure", async () => {
    renderWithProviders(<PressurecookerPage />);
    await scene();
    setSlider(P.valve, 0);
    expect(await screen.findByText(fill(P.status.same, { open: "100.0", slow: "10.3" }))).toBeInTheDocument();
  });

  it("warns on Mont Blanc that water so cool did not soften the measured cubes, and takes it back at the sea", async () => {
    renderWithProviders(<PressurecookerPage />);
    await scene();
    press(P.summit);
    const high = { locked: "112.6", open: "83.6", quick: "5.6", slow: "51.4", times: "9.1" };
    expect(await screen.findByText(`${fill(P.status.sooner, high)} ${P.status.cool}`)).toBeInTheDocument();
    press(P.sea);
    expect(await screen.findByText(START)).toBeInTheDocument();
  });

  it("cooks both pots from cold until the open one is done as well", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    mockExperiments();
    renderWithProviders(<PressurecookerPage />);
    await scene();
    press("Start");
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.queryByText(fill(S.pots.done, { share: "90" }))).not.toBeInTheDocument();
    await act(async () => {
      vi.advanceTimersByTime(12_000);
    });
    expect(screen.getByText(fill(S.pots.done, { share: "90" }))).toBeInTheDocument();
    expect(screen.getByText(fill(S.pots.done, { share: "100" }))).toBeInTheDocument();
  });

  it("sets a check case up, its valve, its cube and its height", async () => {
    renderWithProviders(<PressurecookerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(sliderText(P.edge)).toMatch(/^3\.0\b/);
    expect(sliderText(P.height)).toMatch(/^148\b/);
  });

  it("previews the pots, without a control", async () => {
    renderWithProviders(<PressurecookerPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
