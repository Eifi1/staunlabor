/**
 * The stem that finds its way up, its page against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation
 * explained; every sentence of the status with a setting that gives it; the hour picked by hand and the day that runs; the check
 * cases' "Set it up"; the preview.
 *
 * The plant lies still until the day is started, with reduced motion or without; the one run watched here goes on faked frames.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { UpwardstemPage, UpwardstemPreview } from "./upwardstem-page";

const X = E.upwardstem;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));
const stem = () => screen.findByRole("img", { name: X.view_stem });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const slide = (name: string, value: number) => act(() => void setSlider(name, value));

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the stem that finds its way up", () => {
  it("opens with a pot laid flat, the drawings and every equation explained", async () => {
    renderWithProviders(<UpwardstemPage />);
    expect(plain((await stem()).textContent)).toContain("90°");
    for (const name of [X.view_tip, X.view_trick]) expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(P.status.over, { vertical: "3.6", over: "1.7", rest: "4.1" });
  });

  it("stays slanted, comes up without going past, or needs longer than a day", async () => {
    renderWithProviders(<UpwardstemPage />);
    await stem();
    slide(P.straighten, 0.5);
    says(P.status.short, { rest: "15.4" });
    slide(P.straighten, 0.35);
    slide(P.tilt, 60);
    says(P.status.upright, { near: "2.3", rest: "3.8" });
    slide(P.straighten, 0.5);
    slide(P.tilt, 5);
    says(P.status.leaning, { rest: "0.7" });
    slide(P.tilt, 175);
    slide(P.length, 2);
    slide(P.straighten, 0.05);
    says(P.status.slow, { rest: "0.9" });
  });

  it("tells the angle after the day from the one it would end at, while the tip still moves", async () => {
    renderWithProviders(<UpwardstemPage />);
    await stem();
    slide(P.tilt, 175);
    slide(P.length, 2);
    slide(P.straighten, 0.1);
    says(P.status.late, { now: "97.9", rest: "45.5" });
    slide(P.length, 3);
    slide(P.straighten, 0.05);
    says(P.status.swinging, { vertical: "17.2", over: "37.9", rest: "0.0" });
  });

  it("never rests without a sense of its bend, and straightens on the disc only with it", async () => {
    renderWithProviders(<UpwardstemPage />);
    await stem();
    slide(P.straighten, 0);
    says(P.status.endless, { vertical: "1.9", over: "37.1" });
    pick(P.pots.disc);
    says(P.status.disc_kept, { disc: "2.0", put: "94.5" });
    slide(P.straighten, 0.3);
    says(P.status.disc, { disc: "2.0", put: "74.3", day: "0.1" });
    slide(P.disc_after, 0);
    says(P.status.disc_first);
  });

  it("shows the hour picked by hand", async () => {
    renderWithProviders(<UpwardstemPage />);
    const view = await stem();
    slide(P.hour, 3);
    expect(plain(view.textContent)).toContain("3.0 h");
    expect(plain(view.textContent)).toContain("3°");
    // Another plant is laid down anew.
    slide(P.tilt, 60);
    expect(plain(view.textContent)).toContain("0.0 h");
    expect(plain(view.textContent)).toContain("60°");
  });

  it("lets the day pass at a button's press and stops at its end", async () => {
    renderWithProviders(<UpwardstemPage />);
    const view = await stem();
    slide(P.hour, 23.5);
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press(PLAY.run);
    // The last half hour takes a third of a second; a frame at a time, as each goes on from the one drawn before it.
    for (let frame = 0; frame < 40; frame++) act(() => void vi.advanceTimersByTime(16));
    expect(plain(view.textContent)).toContain("24.0 h");
    expect(plain(view.textContent)).toContain("4°");
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
    press(P.blind);
    expect(sliderText(P.straighten)).toMatch(/^0\.00\b/);
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
  });

  it("stands still while an hour is typed, or the next frame would overwrite it", async () => {
    renderWithProviders(<UpwardstemPage />);
    await stem();
    press(PLAY.start);
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
    act(() => screen.getByRole("slider", { name: P.hour }).focus());
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<UpwardstemPage />);
    await stem();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[5]));
    expect(screen.getByRole("radio", { name: P.pots.disc })).toBeChecked();
    says(P.status.disc, { disc: "2.0", put: "87.0", day: "9.6" });
    act(() => fireEvent.click(buttons[2]));
    expect(screen.getByRole("radio", { name: P.pots.still })).toBeChecked();
    says(P.status.leaning, { rest: "0.7" });
  });

  it("previews the stem, no controls", async () => {
    renderWithProviders(<UpwardstemPreview paused />);
    expect(await stem()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
