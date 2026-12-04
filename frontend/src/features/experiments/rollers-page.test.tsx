/**
 * Rollers of constant width: the page against a mocked engine whose answer is
 * the real engine's (`src/test/experiments.ts`): the board level on Reuleaux
 * triangles while their centres go up and down, the answer held back until
 * the board has gone a quarter turn, the oval that lifts the board, the
 * circle that keeps still, the board pushed by hand, and the check cases'
 * "Set it up".
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, showAnswer } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RollersPage } from "./rollers-page";
import { useTried } from "./tried";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

const R = E.rollers;
const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, value), text);
const pick = (option: string) =>
  fireEvent.click(within(screen.getByRole("radiogroup", { name: R.play.roller })).getByRole("radio", { name: option }));
const pause = () => {
  const button = screen.queryByRole("button", { name: PLAY.pause });
  if (button) fireEvent.click(button);
};

describe("rollers of constant width", () => {
  it("draws the board on its Reuleaux triangles and says why it stays level, every equation explained", async () => {
    renderWithProviders(<RollersPage />);
    expect(await screen.findByRole("img", { name: R.view })).toBeInTheDocument();
    // The page's triangle, 20 cm wide: the board at 20.0 cm; the centre from
    // 8.5 to 11.5 cm, 3.1 cm or 15.5 % of the width; π·w = 62.8 cm round, the
    // board 125.7 cm on in a turn; 281.9, 303.4 and 314.2 cm² for the three.
    expect(screen.getByText(fill(R.sweet.width, { width: "20.0" }))).toBeInTheDocument();
    expect(
      screen.getByText(fill(R.sweet.centre, { high: "11.5", low: "8.5", bob: "3.1", share: "15.5" })),
    ).toBeInTheDocument();
    expect(
      screen.getByText(fill(R.sweet.barbier, { width: "20.0", perimeter: "62.8", board: "125.7" })),
    ).toBeInTheDocument();
    expect(
      screen.getByText(fill(R.sweet.area, { triangle: "281.9", pentagon: "303.4", circle: "314.2" })),
    ).toBeInTheDocument();
    expect(screen.getByText(fill(R.sweet.oval, { perimeter: "62.8" }))).toBeInTheDocument();
    // Seven in the model, six check cases.
    expect(legends()).toHaveLength(13);
  });

  it("holds the verdict back until asked, then says the board stays at 20.0 cm while the centre bobs 3.1 cm", async () => {
    renderWithProviders(<RollersPage />);
    await screen.findByRole("img", { name: R.view });
    pause();
    const verdict = fill(R.play.level, { board: "20.0", bob: "3.1" });
    expect(screen.queryByText(verdict)).not.toBeInTheDocument();
    expect(screen.queryByText(R.play.bob)).not.toBeInTheDocument();
    showAnswer();
    expect(screen.getByText(verdict)).toBeInTheDocument();
    expect(screen.getByText(R.play.bob)).toBeInTheDocument();
    expect(screen.getByText(`${R.play.caption} ${R.play.turned}`)).toBeInTheDocument();
  });

  it("lifts the board by 6.0 cm on the oval, laid in step, and keeps the circle's centre still", async () => {
    renderWithProviders(<RollersPage />);
    await screen.findByRole("img", { name: R.view });
    pick(R.play.shapes.oval);
    await screen.findByRole("img", { name: R.view });
    pause();
    showAnswer();
    expect(await screen.findByText(fill(R.play.heaves, { bob: "6.0" }))).toBeInTheDocument();
    expect(screen.getByText(R.play.heave)).toBeInTheDocument();
    expect(screen.getByText(`${R.play.caption} ${R.play.in_step}`)).toBeInTheDocument();
    expect(screen.getByText(fill(R.sweet.width_oval, { low: "17.0", high: "23.0" }))).toBeInTheDocument();
    pick(R.play.shapes.circle);
    expect(await screen.findByText(fill(R.play.round, { board: "20.0", centre: "10.0" }))).toBeInTheDocument();
    expect(screen.getByText(fill(R.sweet.centre_circle, { centre: "10.0" }))).toBeInTheDocument();
  });

  it("takes the board by mouse or finger, and a quarter turn's push lets the answer out", async () => {
    renderWithProviders(<RollersPage />);
    const view = await screen.findByRole("img", { name: R.view });
    pause();
    // The drawing's pixels one for one, its top left at the box's.
    const [, , w, h] = view.getAttribute("viewBox")!.split(" ").map(Number);
    const box = { left: 0, top: 0, width: w, height: h, right: w, bottom: h, x: 0, y: 0 };
    vi.spyOn(view as unknown as SVGSVGElement, "getBoundingClientRect").mockReturnValue({ ...box, toJSON: () => ({}) });
    const board = view.querySelector("g.cursor-grab")!;
    expect(board).not.toBeNull();
    // 450 px a metre: 40 cm on, more than a quarter turn's 31.4 cm.
    act(() => {
      fireEvent.pointerDown(board, { pointerId: 1, clientX: 200, clientY: 80 });
      fireEvent.pointerMove(view, { pointerId: 1, clientX: 290, clientY: 80 });
      fireEvent.pointerMove(view, { pointerId: 1, clientX: 380, clientY: 80 });
      fireEvent.pointerUp(view, { pointerId: 1 });
    });
    expect(await screen.findByText(fill(R.play.level, { board: "20.0", bob: "3.1" }))).toBeInTheDocument();
  });

  it("sets up the pentagon from its check cases", async () => {
    renderWithProviders(<RollersPage />);
    await screen.findByRole("img", { name: R.view });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() =>
      expect(
        within(screen.getByRole("radiogroup", { name: R.play.roller })).getByRole("radio", {
          name: R.play.shapes.pentagon,
        }),
      ).toBeChecked(),
    );
    expect(
      screen.getByText(fill(R.sweet.centre, { high: "10.5", low: "9.5", bob: "1.0", share: "5.1" })),
    ).toBeInTheDocument();
  });

  it("widens the rollers and the board's height with them", async () => {
    renderWithProviders(<RollersPage />);
    await screen.findByRole("img", { name: R.view });
    setSlider(R.change.width, "30");
    expect(await screen.findByText(fill(R.sweet.width, { width: "30.0" }))).toBeInTheDocument();
  });
});
