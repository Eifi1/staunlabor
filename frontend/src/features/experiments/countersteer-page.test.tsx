/**
 * The countersteering page against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation
 * explained, upright at first; a push to the left that ends in a right-hand bend and one to the right that ends it;
 * the bars forced right, which throw the machine to the left; the bicycle, pushed to the model's end at 30 degrees;
 * the check cases' "Set it up"; and the preview, already leaning.
 *
 * Every ride runs on faked frames, so none has to be waited for.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CountersteerPage, CountersteerPreview } from "./countersteer-page";

const C = E.countersteer;
const S = C.play.status;
/** What a status line says before its figure. */
const before = (line: string) => line.slice(0, line.indexOf("{{"));
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
/** Types `value` into a slider's number. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  act(() => fireEvent.change(box, { target: { value } }));
  act(() => fireEvent.blur(box));
};
/** Lets the ride go on for so many seconds. */
const ride = (seconds: number) =>
  act(async () => {
    vi.advanceTimersByTime(1000 * seconds);
  });
const scene = () => screen.findByRole("img", { name: C.view_scene });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("steering into a bend", () => {
  it("draws the machine, the ride and the trick, every equation explained, upright until the first push", async () => {
    renderWithProviders(<CountersteerPage />);
    await scene();
    for (const name of [C.view_chart, C.view_aside]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(sliderText(C.play.push)).toMatch(/^12\.7\b/);
    expect(sliderText(C.play.speed)).toMatch(/^20\b/);
    expect(status()).toContain(S.ready);
    await ride(2);
    expect(status()).toContain(S.ready);
  });

  it("pushed to the left it leans right and rides a right-hand bend, and a push to the right ends it", async () => {
    renderWithProviders(<CountersteerPage />);
    await scene();
    press(C.play.push_left);
    await ride(0.3);
    expect(status()).toContain(S.pushed_left);
    await ride(1.7);
    expect(status()).toContain(before(S.bend_right));
    await ride(2);
    press(C.play.push_right);
    await ride(4);
    expect(screen.getByText(new RegExp(`^${C.scene.lean} [0-3]\\.\\d°`))).toBeInTheDocument();
    press(C.play.upright);
    expect(status()).toContain(S.ready);
  });

  it("forced right at once it topples to the left within half a second", async () => {
    renderWithProviders(<CountersteerPage />);
    await scene();
    press(C.play.force);
    await ride(0.2);
    expect(status()).toContain(S.falling);
    await ride(0.6);
    expect(status()).toContain(S.fallen.replace("{{s}}", "0.47"));
    // A new push starts upright again.
    press(C.play.push_right);
    await ride(2);
    expect(status()).toContain(before(S.bend_left));
  });

  it("takes the bicycle at its own speed and push, and stops at 30 degrees, where the model does", async () => {
    renderWithProviders(<CountersteerPage />);
    await scene();
    pick(C.play.machines.bicycle);
    expect(sliderText(C.play.speed)).toMatch(/^7\b/);
    expect(sliderText(C.play.push)).toMatch(/^0\.44\b/);
    typeIn(C.play.speed, "m/s", "4");
    typeIn(C.play.push, "N·m", "1");
    expect(screen.getByText(C.figures.past)).toBeInTheDocument();
    press(C.play.push_left);
    await ride(2);
    expect(status()).toContain(S.limit);
    // The bars stand at some 20 degrees, twelve times that is past what is drawn: they stop, as the caption says.
    expect(C.play.caption).toContain("stop at 65°");
    expect(document.querySelector('g[transform$="rotate(65.00)"]')).toBeInTheDocument();
  });

  it("sets up the check cases: the bicycle's push, and the motorbike's bars forced", async () => {
    renderWithProviders(<CountersteerPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    expect(screen.getByRole("radio", { name: C.play.machines.bicycle })).toBeChecked();
    await ride(2.5);
    expect(status()).toContain(before(S.bend_right));
    act(() => fireEvent.click(buttons[4]));
    expect(sliderText(C.play.speed)).toMatch(/^20\b/);
    await ride(0.8);
    expect(status()).toContain(S.fallen.replace("{{s}}", "0.47"));
  });

  it("previews the motorbike leaning right, no controls", async () => {
    renderWithProviders(<CountersteerPreview paused />);
    expect(await scene()).toBeInTheDocument();
    // 1.4 s after a push to the left.
    expect(screen.getByText(new RegExp(`^${C.scene.lean} .*${C.scene.right}$`))).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
