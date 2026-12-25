/**
 * The hot-air balloon's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; cold on the ground, warm enough by the button, too heavy on a summer's day and
 * hopeless in the heat; the burner lit until it can get no hotter; the large bag that leaves the model; the check cases'
 * "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { BalloonPage, BalloonPreview } from "./balloon-page";

const B = E.balloon;
const S = B.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const scene = () => screen.findByRole("img", { name: B.view_scene });

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the hot-air balloon", () => {
  it("draws the balloon, the chart and the trick, every equation explained, cold on the ground at first", async () => {
    renderWithProviders(<BalloonPage />);
    await scene();
    expect(screen.getByRole("img", { name: B.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: B.view_trick })).toBeInTheDocument();
    // Four in the model, one in the trick, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(status()).toContain(fill(S.cold, { load: "724" }));
    expect(screen.getByText("+44 Pa")).toBeInTheDocument();
  });

  it("takes off at 99 degrees, higher on a cold morning, and stays down on a summer's day", async () => {
    renderWithProviders(<BalloonPage />);
    await scene();
    press(B.play.needed);
    expect(status()).toContain(fill(S.floats, { inside: "99.0", height: "42" }));
    press(B.play.morning);
    expect(status()).toContain(fill(S.floats, { inside: "99.0", height: "5,619" }));
    press(B.play.summer);
    expect(status()).toContain(fill(S.grounded, { lift: "611", missing: "113" }));
    press(B.play.cool);
    expect(status()).toContain(fill(S.cold, { load: "724" }));
    expect(sliderText(B.play.inside)).toMatch(/^30\.0/);
  });

  it("cannot lift five people at 40 degrees, however hot the bag", async () => {
    renderWithProviders(<BalloonPage />);
    await scene();
    setSlider(B.play.outside, 40);
    setSlider(B.play.inside, 120);
    expect(status()).toContain(fill(S.never, { lift: "650", missing: "74" }));
    expect(screen.getByRole("button", { name: B.play.needed })).toBeDisabled();
    expect(screen.getByText(B.play.needed_none)).toBeInTheDocument();
  });

  it("leaves the model's air with the largest bag and one person", async () => {
    renderWithProviders(<BalloonPage />);
    await scene();
    setSlider(B.play.volume, 6000);
    setSlider(B.play.people, 1);
    setSlider(B.play.inside, 120);
    expect(status()).toContain(fill(S.beyond, { height: "11,000" }));
  });

  it("warms the bag while the burner is lit, to 120 degrees and no further, and the balloon rises", async () => {
    renderWithProviders(<BalloonPage />);
    await scene();
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press(DEFAULT_PLAY_CONTROLS_LABELS.start);
    // One frame an `act`, so that each sees the last one's temperature.
    for (let i = 0; i < 1200; i += 1) act(() => void vi.advanceTimersByTime(16));
    expect(status()).toContain(fill(S.floats, { inside: "120.0", height: "4,326" }));
    expect(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.run })).toBeInTheDocument();
    // The drawn balloon has arrived there too.
    expect(screen.getAllByText("4,326 m").length).toBeGreaterThan(0);
  }, 180_000);

  it("sets up the check cases", async () => {
    renderWithProviders(<BalloonPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(sliderText(B.play.inside)).toMatch(/^120\.0/);
    act(() => fireEvent.click(buttons[3]));
    expect(sliderText(B.play.outside)).toMatch(/^0\b/);
  });

  it("previews the balloon, no controls", async () => {
    renderWithProviders(<BalloonPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
