/**
 * The ballistic pendulum's page against a mocked engine whose answer is the
 * real engine's (`src/test/experiments.ts`): the scene, the chart and the
 * trick's arrows, every equation explained, the ball ready and the answer held;
 * thrown into the sand, the box swings to 15.0° and rises 3.41 cm; off the hard
 * board the ball bounces back at 9.82 m/s and the box rises 10.46 cm, the
 * answer's 3.06 times; Robins' musket ball draws his ribbon out 43.8 cm; the
 * check cases' "Set it up"; and the preview.
 *
 * The clock runs on faked animation frames, so a throw is read without waiting
 * for it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BallisticPage, BallisticPreview } from "./ballistic-page";
import { useTried } from "./tried";

const B = E.ballistic;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.split(`{{${key}}}`).join(value), line);
/** The play's line under the sliders: the ball and the swing. */
const status = () => screen.getAllByRole("status").find((element) => element.textContent?.includes("m/s"))?.textContent;
const scene = () => screen.findByRole("img", { name: B.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const frames = async (ms: number) => {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
};
const answer = fill(B.play.answer, { e: "0.75", higher: "3.06" });
const S = B.play.status;

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the ballistic pendulum", () => {
  it("draws the box, the chart and the arrows, every equation explained, the ball ready and the answer held", async () => {
    renderWithProviders(<BallisticPage />);
    await scene();
    expect(screen.getByRole("img", { name: B.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: B.view_trick })).toBeInTheDocument();
    // Seven in the background, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(15);
    expect(status()).toBe(fill(S.ready, { v: "15.0" }));
    expect(sliderText(B.play.ball)).toMatch(/^57\.7\b/);
    expect(sliderText(B.play.speed)).toMatch(/^15\.0\b/);
    expect(sliderText(B.play.mass)).toMatch(/^1\.00\b/);
    expect(sliderText(B.play.length)).toMatch(/^1\.00\b/);
    expect(screen.getByRole("button", { name: E.frame.show })).toBeInTheDocument();
    expect(screen.queryByText(answer)).not.toBeInTheDocument();
    expect(screen.getByText(B.model.hit_numbers)).toBeInTheDocument();
    expect(screen.getByText(B.sweet.numbers)).toBeInTheDocument();
  });

  it("throws into the sand: the box swings to 15.0° and rises 3.41 cm, and the answer is out", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<BallisticPage />);
    await scene();
    press("Start");
    expect(screen.getByText(answer)).toBeInTheDocument();
    await frames(1500);
    await waitFor(() =>
      expect(status()).toBe(`${fill(S.sand, { V: "0.82" })} ${fill(S.swing, { top: "15.0", rise: "3.41" })}`),
    );
  }, 30000);

  it("off the hard board the ball bounces back and the box rises 10.46 cm", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<BallisticPage />);
    await scene();
    pick(B.play.face_board);
    press("Start");
    await frames(1500);
    await waitFor(() =>
      expect(status()).toBe(
        `${fill(S.bounced, { back: "9.82", V: "1.43" })} ${fill(S.swing, { top: "26.4", rise: "10.46" })}`,
      ),
    );
  }, 30000);

  it("swings Robins' pendulum: his musket ball at 510.0 m/s draws the ribbon out 43.8 cm", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    renderWithProviders(<BallisticPage />);
    await scene();
    pick(B.play.pendulum_robins);
    await waitFor(() => expect(sliderText(B.play.speed)).toMatch(/^510\.0\b/));
    expect(sliderText(B.play.ball)).toMatch(/^37\.8\b/);
    expect(screen.getByText(B.play.robins_note)).toBeInTheDocument();
    press("Start");
    await frames(1500);
    await waitFor(() =>
      expect(status()).toBe(`${fill(S.wood, { V: "1.01" })} ${fill(S.swing_robins, { top: "13.9", chord: "43.8" })}`),
    );
  }, 30000);

  it("sets up Hutton's ribbon and Wikipedia's swing to 10°", async () => {
    renderWithProviders(<BallisticPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(B.play.speed)).toMatch(/^510\.0\b/));
    expect(sliderText(B.play.ball)).toMatch(/^37\.8\b/);
    expect(await screen.findByText(answer)).toBeInTheDocument();
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => expect(sliderText(B.play.speed)).toMatch(/^10\.0\b/));
    expect(sliderText(B.play.length)).toMatch(/^1\.00\b/);
  });

  it("previews the throws, no controls", async () => {
    renderWithProviders(<BallisticPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
