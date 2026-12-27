/**
 * The trap that counts to two, its page against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation
 * explained; the reader's touches, too soon, in time and too late; the clock's beat, fast enough and too slow; the three ways a leaf
 * can go; the check cases' "Set it up"; the preview.
 *
 * The trap waits for the first touch, with reduced motion or without; the runs watched here go on faked frames.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FlytrapPage, FlytrapPreview } from "./flytrap-page";

const X = E.flytrap;
const P = X.play;
const S = P.status;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));
const trap = () => screen.findByRole("img", { name: X.view_trap });
const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => act(() => fireEvent.click(button(name)));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const slide = (name: string, value: number) => act(() => void setSlider(name, value));
const fakeFrames = () => vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
/** A frame at a time, as each goes on from the one drawn before it. */
const frames = (count: number) => {
  for (let frame = 0; frame < count; frame++) act(() => void vi.advanceTimersByTime(16));
};

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the trap that counts to two", () => {
  it("opens with a trap nothing has touched, the drawings and every equation explained", async () => {
    renderWithProviders(<FlytrapPage />);
    expect(plain((await trap()).textContent)).toBe("0.0 µC0.0 s");
    for (const name of [X.view_charge, X.view_shapes]) expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(S.idle);
    expect(button(P.replay)).toBeDisabled();
  });

  it("shuts at the second touch, but not at one that comes too soon", async () => {
    renderWithProviders(<FlytrapPage />);
    const view = await trap();
    fakeFrames();
    press(P.touch);
    expect(plain(view.textContent)).toMatch(/^6\.0 µC/);
    frames(20);
    says(S.holds);
    press(P.touch);
    says(S.soon);
    frames(60);
    press(P.touch);
    says(S.moving);
    expect(button(P.touch)).toBeDisabled();
    frames(40);
    says(S.snap, { signals: "2", quick: "0.10" });
    press(P.replay);
    says(S.moving);
    expect(screen.getByRole("radio", { name: E.play.speeds["0_1"] })).toBeChecked();
    press(PLAY.restart);
    says(S.idle);
    expect(screen.getByRole("radio", { name: E.play.speeds["1"] })).toBeChecked();
  }, 60_000);

  it("forgets a touch after a while", async () => {
    renderWithProviders(<FlytrapPage />);
    await trap();
    fakeFrames();
    pick(E.play.speeds["10"]);
    press(P.touch);
    // Some nineteen seconds ten times as fast.
    frames(120);
    says(S.faded);
  }, 60_000);

  it("lets a clock touch, fast enough and too slowly", async () => {
    renderWithProviders(<FlytrapPage />);
    await trap();
    pick(P.touchers.clock);
    says(S.ready, { gap: "10.0" });
    expect(screen.queryByRole("button", { name: P.touch })).not.toBeInTheDocument();
    slide(P.gap, 5);
    slide(P.bulge, 7);
    fakeFrames();
    pick(E.play.speeds["10"]);
    press(PLAY.start);
    frames(60);
    says(S.smooth, { signals: "2", quick: "0.25" });
    slide(P.bulge, 15);
    says(S.ready, { gap: "5.0" });
    press(PLAY.start);
    frames(60);
    says(S.stuck, { signals: "2" });
  }, 60_000);

  it("gives up on too slow a beat", async () => {
    renderWithProviders(<FlytrapPage />);
    await trap();
    pick(P.touchers.clock);
    slide(P.gap, 37);
    expect(screen.getByText(P.needed_never)).toBeInTheDocument();
    fakeFrames();
    pick(E.play.speeds["10"]);
    press(PLAY.start);
    // Eight touches 37 s apart are 296 s, ten times as fast.
    frames(1900);
    says(S.never, { beats: "8", gap: "37.0" });
  }, 180_000);

  it("sets up the check cases", async () => {
    renderWithProviders(<FlytrapPage />);
    await trap();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    says(S.ready, { gap: "36.5" });
    expect(screen.getByRole("radio", { name: P.touchers.clock })).toBeChecked();
    act(() => fireEvent.click(buttons[4]));
    expect(sliderText(P.bulge)).toMatch(/^8\.9\b/);
  });

  it("previews the trap, no controls", async () => {
    renderWithProviders(<FlytrapPreview paused />);
    expect(await trap()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
