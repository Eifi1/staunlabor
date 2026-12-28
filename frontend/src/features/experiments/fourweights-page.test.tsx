/**
 * Four weights for forty loads, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the balance
 * and the stair, every equation explained; the status with the left pan, the right pan too heavy and level, with a load that needs both pans
 * and one that these weights cannot weigh; the solution; a click on a weight and on a load; the animation to its end; a check's "Set it
 * up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FourweightsPage, FourweightsPreview } from "./fourweights-page";

const X = E.fourweights;
const P = X.play;
const S = P.status;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const scene = () => screen.findByRole("img", { name: X.view_scene });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
/** Moves the weight of `kg` to a pan, or aside, by its control. */
const move = (kg: number, spot: string) =>
  act(() =>
    fireEvent.click(
      within(screen.getByRole("radiogroup", { name: fill(P.weight, { kg: String(kg) }) })).getByRole("radio", {
        name: spot,
      }),
    ),
  );
/** Whether the page's own line says so: the kit's tiles have status regions of their own. */
const says = (line: string, values: Record<string, string>, can: string) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(
    plain(`${fill(line, values)} ${can}`),
  );

/** Frames by hand, each a twentieth of a second, the longest step the kit's loop takes: the animation stands until they come. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (length: number) => {
  // The loop counts from the browser's clock when it starts.
  now = Math.max(now, performance.now());
  for (let i = 0; i < length * 20; i += 1) {
    act(() => {
      now += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
    });
  }
};

beforeEach(() => {
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("four weights for forty loads", () => {
  it("draws the balance and the stair, every equation explained", async () => {
    renderWithProviders(<FourweightsPage />);
    expect(plain((await scene()).textContent)).toContain("5 kg");
    expect(plain(screen.getByRole("img", { name: X.view_stair }).textContent)).toContain("27 kg: 14–40");
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    says(S.left_heavy, { over: "5", left: "5", right: "0" }, S.can_both);
  });

  it("says which pan is too heavy, until 5 kg are weighed with weights beside the load", async () => {
    renderWithProviders(<FourweightsPage />);
    await scene();
    move(9, P.place.right);
    says(S.right_heavy, { over: "4", left: "5", right: "9" }, S.can_both);
    move(1, P.place.left);
    move(3, P.place.left);
    says(S.level, { left: "5 + 1 + 3", right: "9" }, S.can_both);
    press(DEFAULT_PLAY_CONTROLS_LABELS.restart);
    says(S.left_heavy, { over: "5", left: "5", right: "0" }, S.can_both);
  });

  it("lays the solution, unless these weights cannot weigh the load", async () => {
    renderWithProviders(<FourweightsPage />);
    await scene();
    setSlider(P.load, 20);
    press(P.lay);
    says(S.level, { left: "20 + 1 + 9", right: "3 + 27" }, S.can_both);
    act(() => fireEvent.click(screen.getByRole("radio", { name: "1, 2, 4, 8" })));
    says(S.left_heavy, { over: "20", left: "20", right: "0" }, S.cannot);
    expect(screen.getByRole("button", { name: P.lay })).toBeDisabled();
    setSlider(P.load, 15);
    press(P.lay);
    says(S.level, { left: "15", right: "1 + 2 + 4 + 8" }, S.can_right);
  });

  it("moves a weight and takes a load by a click on the drawing", async () => {
    renderWithProviders(<FourweightsPage />);
    const drawing = await scene();
    // The strip under the balance stands last in the drawing.
    act(() => fireEvent.click(within(drawing).getAllByText("13").at(-1)!));
    expect(sliderText(P.load)).toMatch(/^13/);
    // The weights come before the strip: right, beside the load, aside again.
    const weight = () => within(drawing).getAllByText("27")[0];
    act(() => fireEvent.click(weight()));
    says(S.right_heavy, { over: "14", left: "13", right: "27" }, S.can_right);
    act(() => fireEvent.click(weight()));
    says(S.left_heavy, { over: "40", left: "40", right: "0" }, S.can_right);
    act(() => fireEvent.click(weight()));
    says(S.left_heavy, { over: "13", left: "13", right: "0" }, S.can_right);
  });

  it("weighs one load after another up to the last, and stops for the reader's hand", async () => {
    renderWithProviders(<FourweightsPage />);
    await scene();
    setSlider(P.load, 38);
    press(DEFAULT_PLAY_CONTROLS_LABELS.start);
    says(S.level, { left: "38 + 1", right: "3 + 9 + 27" }, S.can_both);
    passSeconds(2);
    says(S.level, { left: "39", right: "3 + 9 + 27" }, S.can_right);
    passSeconds(4);
    says(S.level, { left: "40", right: "1 + 3 + 9 + 27" }, S.can_right);
    // At the end it offers to begin again, with 1 kg.
    press(DEFAULT_PLAY_CONTROLS_LABELS.start);
    says(S.level, { left: "1", right: "1" }, S.can_right);
    setSlider(P.load, 7);
    passSeconds(3);
    expect(sliderText(P.load)).toMatch(/^7/);
  });

  it("sets up a check's weights and load, weighed", async () => {
    renderWithProviders(<FourweightsPage />);
    await scene();
    // Two of the six have nothing to set.
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(4);
    act(() => fireEvent.click(buttons[2]));
    says(S.level, { left: "15", right: "1 + 2 + 4 + 8" }, S.can_right);
    act(() => fireEvent.click(buttons[0]));
    says(S.level, { left: "40", right: "1 + 3 + 9 + 27" }, S.can_right);
  });

  it("previews a load weighed with all four, no controls", async () => {
    renderWithProviders(<FourweightsPreview paused />);
    expect(plain((await scene()).textContent)).toContain("27 kg");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
